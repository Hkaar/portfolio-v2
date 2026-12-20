// Static server for the Vercel build output, used by Playwright. Mirrors clean-URL rules:
// `/about` → `about/index.html`, unknown paths → the built 404 page.
import { createServer } from 'node:http';
import { stat, readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../.vercel/output/static/', import.meta.url));
const port = Number(process.env.PORT ?? 4173);

const TYPES = {
	'.html': 'text/html; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.json': 'application/json',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.jpg': 'image/jpeg',
	'.webp': 'image/webp',
	'.avif': 'image/avif',
	'.woff2': 'font/woff2',
	'.txt': 'text/plain; charset=utf-8',
	'.xml': 'application/xml',
	'.webmanifest': 'application/manifest+json',
	'.mp4': 'video/mp4',
	'.webm': 'video/webm',
};

async function fileFor(pathname) {
	const clean = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, '');
	const candidates = [clean];
	if (!extname(clean)) candidates.push(join(clean, 'index.html'), `${clean}.html`);
	for (const candidate of candidates) {
		const full = join(root, candidate);
		if (!full.startsWith(root)) continue;
		try {
			if ((await stat(full)).isFile()) return full;
		} catch {
			// try the next candidate
		}
	}
	return null;
}

const server = createServer(async (req, res) => {
	const { pathname } = new URL(req.url ?? '/', 'http://localhost');
	const file = await fileFor(pathname);
	if (file) {
		res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
		res.end(await readFile(file));
		return;
	}
	const notFound = join(root, '404.html');
	res.writeHead(404, { 'content-type': TYPES['.html'] });
	res.end(await readFile(notFound).catch(() => 'Not found'));
});

server.listen(port, () => {
	console.log(`serving ${root} on http://localhost:${port}`);
});
