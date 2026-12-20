import { createClient } from '@sanity/client';
import { Resend } from 'resend';
import { getServerEnv } from '../env.ts';
import { SANITY_CONFIG } from '../sanity/client.ts';
import type { ContactDeps } from './handler.ts';

const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

function required(name: string, value: string | undefined): string {
	if (!value) throw new Error(`${name} is not set. Add it to the environment (see .env.example).`);
	return value;
}

/** Real dependencies. Built on the first request, so a missing variable fails only the endpoint. */
export function createContactDeps(): ContactDeps {
	const env = getServerEnv();
	const writeClient = createClient({
		...SANITY_CONFIG,
		useCdn: false,
		token: required('SANITY_API_WRITE_TOKEN', env.SANITY_API_WRITE_TOKEN),
	});
	const resend = new Resend(required('RESEND_API_KEY', env.RESEND_API_KEY));
	const from = required('CONTACT_FROM_EMAIL', env.CONTACT_FROM_EMAIL);
	const to = required('CONTACT_TO_EMAIL', env.CONTACT_TO_EMAIL);
	const secret = required('TURNSTILE_SECRET_KEY', env.TURNSTILE_SECRET_KEY);

	return {
		async verifyTurnstile(token, remoteIp) {
			const form = new URLSearchParams({ secret, response: token });
			if (remoteIp) form.set('remoteip', remoteIp);
			try {
				const res = await fetch(TURNSTILE_VERIFY_URL, { method: 'POST', body: form });
				if (!res.ok) return false;
				const result = (await res.json()) as { success?: boolean };
				return result.success === true;
			} catch (error) {
				// An unreachable verifier counts as a failed check: the visitor gets a retry message.
				console.error(
					'[contact] turnstile unreachable',
					error instanceof Error ? error.name : 'unknown',
				);
				return false;
			}
		},
		async store(message) {
			await writeClient.create({
				_type: 'contactMessage',
				name: message.name,
				email: message.email,
				message: message.message,
				locale: message.locale,
				createdAt: message.createdAt,
				handled: message.handled,
			});
		},
		async mail(message) {
			const { error } = await resend.emails.send({
				from,
				to,
				replyTo: message.email,
				// Plain text only, so the sender's input never becomes markup. Control characters
				// are removed from the subject to keep it on one line.
				subject: `New message from ${message.name}`.replace(/\p{Cc}/gu, ' '),
				text: `${message.message}\n\n— ${message.name} <${message.email}> (${message.locale})`,
			});
			if (error) throw new Error(`Resend rejected the message (${error.name})`);
		},
	};
}
