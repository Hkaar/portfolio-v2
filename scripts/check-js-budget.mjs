// Gzipped JS budget for the home page: external <script src> and modulepreload targets in the built
// index.html must total at most 120 KB, and the page must ship no Astro island (hydrated component)
// and no React chunk.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const OUT = '.vercel/output/static';
const LIMIT_BYTES = 120 * 1024;

const html = await readFile(join(OUT, 'index.html'), 'utf8');
const failures = [];

if (html.includes('astro-island')) {
	failures.push('index.html contains astro-island: the home page must not hydrate components');
}

const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]+)"`))?.[1];
const refs = new Set();
for (const [tag] of html.matchAll(/<script\b[^>]*>/g)) {
	const src = attr(tag, 'src');
	if (src) refs.add(src);
}
for (const [tag] of html.matchAll(/<link\b[^>]*>/g)) {
	if (attr(tag, 'rel') === 'modulepreload' && attr(tag, 'href')) refs.add(attr(tag, 'href'));
}

for (const ref of refs) {
	if (/react/i.test(ref))
		failures.push(`${ref} is a React chunk; the home page must not load React`);
}

let total = 0;
for (const ref of refs) {
	const gz = gzipSync(await readFile(join(OUT, ref.split('?')[0]))).length;
	total += gz;
	console.log(`${(gz / 1024).toFixed(1).padStart(7)} KB  ${ref}`);
}
console.log(`${(total / 1024).toFixed(1).padStart(7)} KB  total gzipped (budget 120 KB)`);

if (total > LIMIT_BYTES) {
	failures.push(`JS budget exceeded: ${(total / 1024).toFixed(1)} KB > 120 KB`);
}
if (failures.length) {
	for (const failure of failures) console.error(`check:budget: ${failure}`);
	process.exit(1);
}
