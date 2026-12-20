import type { APIRoute } from 'astro';
import { getResumePdf } from '../../lib/resume/getResumePdf.ts';
import { loadResume } from '../../lib/sanity/loaders.ts';

export const prerender = true;

export const GET: APIRoute = async ({ site }) => {
	const bytes = await getResumePdf('id', { load: loadResume, site });
	return new Response(bytes, {
		headers: {
			'Content-Type': 'application/pdf',
			'Content-Disposition': 'inline; filename="resume-id.pdf"',
		},
	});
};
