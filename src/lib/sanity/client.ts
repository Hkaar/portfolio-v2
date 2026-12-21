import { createClient } from '@sanity/client';
import { API_VERSION } from './apiVersion.ts';

const projectId = import.meta.env.PUBLIC_SANITY_PROJECT_ID;
if (!projectId) throw new Error('PUBLIC_SANITY_PROJECT_ID is not set. Copy .env.example to .env.');

export const SANITY_CONFIG = {
	projectId,
	dataset: import.meta.env.PUBLIC_SANITY_DATASET || 'development',
	apiVersion: API_VERSION,
} as const;

/** Read-only client used at build time. The token is server-side only and optional for public datasets. */
export const sanityClient = createClient({
	...SANITY_CONFIG,
	useCdn: false,
	perspective: 'published',
	token: import.meta.env.SANITY_API_READ_TOKEN || undefined,
});
