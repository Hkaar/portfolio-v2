import { z } from 'zod';

/** Shared by the React form (client validation) and the API route (server validation). */
export const contactSchema = z.object({
	name: z.string().trim().min(1).max(100),
	email: z.string().trim().pipe(z.email().max(200)),
	message: z.string().trim().min(10).max(5000),
	/** Honeypot. Real users leave it empty; the handler answers filled-in submissions silently. */
	website: z.string().max(0).default(''),
	locale: z.enum(['en', 'id']),
	turnstileToken: z.string().min(1),
});

export type ContactPayload = z.infer<typeof contactSchema>;
