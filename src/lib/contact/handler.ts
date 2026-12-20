import { contactSchema, type ContactPayload } from './schema.ts';

/** Largest accepted request body, in bytes. */
export const MAX_BODY_BYTES = 20_000;

export type ContactDeps = {
	/** Returns true when Cloudflare Turnstile accepts the token. */
	verifyTurnstile: (token: string, remoteIp: string | null) => Promise<boolean>;
	/** Stores the message. Throws on failure. */
	store: (message: ContactPayload & { createdAt: string; handled: false }) => Promise<void>;
	/** Sends the notification email. Throws on failure. */
	mail: (message: ContactPayload) => Promise<void>;
	now?: () => Date;
};

const json = (body: unknown, status: number) =>
	new Response(JSON.stringify(body), {
		status,
		headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
	});

const invalid = () => json({ ok: false, error: 'invalid' }, 400);

/** The first hop in `x-forwarded-for`, or null when the header is missing. */
export function clientIp(request: Request): string | null {
	const first = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
	return first || null;
}

export type ContactHandler = (request: Request) => Promise<Response>;

export function createContactHandler(deps: ContactDeps): ContactHandler {
	const now = deps.now ?? (() => new Date());

	return async function handle(request: Request): Promise<Response> {
		if (request.method !== 'POST') return json({ ok: false, error: 'method' }, 405);

		const raw = await request.text();
		if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) return invalid();

		let body: unknown;
		try {
			body = JSON.parse(raw);
		} catch {
			return invalid();
		}
		if (typeof body !== 'object' || body === null) return invalid();

		// Honeypot first: a filled-in field means a bot. Answer like success and store nothing.
		if ('website' in body && body.website !== '' && body.website != null) {
			return json({ ok: true }, 200);
		}

		const parsed = contactSchema.safeParse(body);
		if (!parsed.success) return invalid();
		const message = parsed.data;

		if (!(await deps.verifyTurnstile(message.turnstileToken, clientIp(request)))) {
			return json({ ok: false, error: 'verification' }, 400);
		}

		try {
			await deps.store({ ...message, createdAt: now().toISOString(), handled: false });
			await deps.mail(message);
		} catch (error) {
			// Log the error type only. The message body and the input never reach the logs.
			console.error('[contact] delivery failed', error instanceof Error ? error.name : 'unknown');
			return json({ ok: false, error: 'server' }, 500);
		}

		return json({ ok: true }, 200);
	};
}
