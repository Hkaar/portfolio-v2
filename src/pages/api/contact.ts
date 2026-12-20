import type { APIRoute } from 'astro';
import { createContactHandler, type ContactHandler } from '../../lib/contact/handler.ts';
import { createContactDeps } from '../../lib/contact/services.ts';

// The only on-demand route. Everything else is static.
export const prerender = false;

let handle: ContactHandler | undefined;
export const POST: APIRoute = ({ request }) => {
	handle ??= createContactHandler(createContactDeps());
	return handle(request);
};
