import { z } from 'zod';

// Server-only variables. Everything is optional here so the static build runs without them.
// Each consumer checks the variables it needs (the contact endpoint, the GitHub section).
const serverEnvSchema = z.object({
	SANITY_API_WRITE_TOKEN: z.string().optional(),
	RESEND_API_KEY: z.string().optional(),
	CONTACT_TO_EMAIL: z.string().optional(),
	CONTACT_FROM_EMAIL: z.string().optional(),
	TURNSTILE_SECRET_KEY: z.string().optional(),
	GITHUB_TOKEN: z.string().optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let parsed: ServerEnv | undefined;

/** Parsed once, on first use, so importing this module never fails. */
export function getServerEnv(): ServerEnv {
	parsed ??= serverEnvSchema.parse(import.meta.env);
	return parsed;
}
