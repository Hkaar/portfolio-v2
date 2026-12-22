// Static server for the Vercel build output, used by Playwright and local Lighthouse runs.
// Mirrors clean-URL rules and Vercel's brotli/gzip compression:
// `/about` → `about/index.html`, unknown paths → the built 404 page.
import { createServer } from 'node:http';
import { stat, readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, gzipSync } from 'node:zlib';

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

// Text types only; images, fonts and video are already compressed (as on Vercel).
const COMPRESSIBLE = new Set([
	'.html',
	'.css',
	'.js',
	'.json',
	'.svg',
	'.txt',
	'.xml',
	'.webmanifest',
]);
// Brotli at quality 11 is slow on large bundles; e2e runs request the same files many times.
const compressed = new Map();

function encode(file, body, acceptEncoding) {
	if (!COMPRESSIBLE.has(extname(file))) return { body, encoding: null };
	const encoding = /\bbr\b/.test(acceptEncoding)
		? 'br'
		: /\bgzip\b/.test(acceptEncoding)
			? 'gzip'
			: null;
	if (!encoding) return { body, encoding };
	const key = `${encoding}:${file}`;
	let cached = compressed.get(key);
	if (!cached) {
		cached = encoding === 'br' ? brotliCompressSync(body) : gzipSync(body);
		compressed.set(key, cached);
	}
	return { body: cached, encoding };
}

function send(res, status, file, body, acceptEncoding) {
	const encoded = encode(file, body, acceptEncoding);
	const headers = {
		'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
		vary: 'accept-encoding',
	};
	if (encoded.encoding) headers['content-encoding'] = encoded.encoding;
	res.writeHead(status, headers);
	res.end(encoded.body);
}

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
	const acceptEncoding = req.headers['accept-encoding'] ?? '';
	const file = await fileFor(pathname);
	if (file) {
		send(res, 200, file, await readFile(file), acceptEncoding);
		return;
	}
	const notFound = join(root, '404.html');
	const body = await readFile(notFound).catch(() => Buffer.from('Not found'));
	send(res, 404, notFound, body, acceptEncoding);
});

server.listen(port, () => {
	console.log(`serving ${root} on http://localhost:${port}`);
});
