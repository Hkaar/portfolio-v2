import { describe, expect, it, vi } from 'vitest';
import {
	createContactHandler,
	MAX_BODY_BYTES,
	type ContactDeps,
} from '../src/lib/contact/handler.ts';

const valid = {
	name: 'Ada',
	email: 'ada@example.com',
	message: 'Hello, I would like to talk about a project.',
	website: '',
	locale: 'en',
	turnstileToken: 'token-123',
};

function setup(overrides: Partial<ContactDeps> = {}) {
	const deps = {
		verifyTurnstile: vi.fn(async () => true),
		store: vi.fn(async () => {}),
		mail: vi.fn(async () => {}),
		now: () => new Date('2025-01-01T00:00:00Z'),
		...overrides,
	};
	const handle = createContactHandler(deps);
	const post = (body: unknown) =>
		handle(
			new Request('https://example.com/api/contact', {
				method: 'POST',
				headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.7, 10.0.0.1' },
				body: typeof body === 'string' ? body : JSON.stringify(body),
			}),
		);
	return { deps, post };
}

describe('contact endpoint', () => {
	it('stores and mails a valid message, answering with a bare ok', async () => {
		const { deps, post } = setup();
		const res = await post(valid);
		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ ok: true });
		expect(deps.verifyTurnstile).toHaveBeenCalledWith('token-123', '203.0.113.7');
		expect(deps.store).toHaveBeenCalledTimes(1);
		expect(deps.store).toHaveBeenCalledWith(
			expect.objectContaining({
				name: 'Ada',
				locale: 'en',
				handled: false,
				createdAt: '2025-01-01T00:00:00.000Z',
			}),
		);
		expect(deps.mail).toHaveBeenCalledTimes(1);
	});

	it('answers a filled honeypot like success and stores nothing', async () => {
		const { deps, post } = setup();
		const res = await post({ ...valid, website: 'http://spam.example' });
		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ ok: true });
		expect(deps.verifyTurnstile).not.toHaveBeenCalled();
		expect(deps.store).not.toHaveBeenCalled();
		expect(deps.mail).not.toHaveBeenCalled();
	});

	it('rejects a failed Turnstile check without storing', async () => {
		const { deps, post } = setup({ verifyTurnstile: vi.fn(async () => false) });
		const res = await post(valid);
		expect(res.status).toBe(400);
		expect(await res.json()).toEqual({ ok: false, error: 'verification' });
		expect(deps.store).not.toHaveBeenCalled();
		expect(deps.mail).not.toHaveBeenCalled();
	});

	it('rejects invalid input with a generic error', async () => {
		const { deps, post } = setup();
		const res = await post({ ...valid, email: 'not-an-email' });
		expect(res.status).toBe(400);
		expect(await res.json()).toEqual({ ok: false, error: 'invalid' });
		expect(deps.store).not.toHaveBeenCalled();
	});

	it('rejects malformed JSON and oversized bodies', async () => {
		const { post } = setup();
		expect((await post('{not json')).status).toBe(400);
		const big = JSON.stringify({ ...valid, message: 'x'.repeat(MAX_BODY_BYTES) });
		expect((await post(big)).status).toBe(400);
	});

	it('returns 500 without echoing input when storage fails', async () => {
		const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
		const { deps, post } = setup({
			store: vi.fn(async () => {
				throw new Error('sanity down');
			}),
		});
		const res = await post(valid);
		expect(res.status).toBe(500);
		const text = await res.text();
		expect(text).toBe(JSON.stringify({ ok: false, error: 'server' }));
		expect(text).not.toContain('Hello, I would');
		expect(deps.mail).not.toHaveBeenCalled();
		const logged = consoleError.mock.calls.flat().join(' ');
		expect(logged).not.toContain('Hello, I would');
		consoleError.mockRestore();
	});

	it('returns 500 when the email provider fails', async () => {
		const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
		const { post } = setup({
			mail: vi.fn(async () => {
				throw new Error('resend rejected');
			}),
		});
		expect((await post(valid)).status).toBe(500);
		consoleError.mockRestore();
	});
});
