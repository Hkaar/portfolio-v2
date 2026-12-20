import type { APIRoute } from 'astro';
import { buildFeed } from '../../lib/blog/feed.ts';

export const GET: APIRoute = (context) => buildFeed(context, 'id');
