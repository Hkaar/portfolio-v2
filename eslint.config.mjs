import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';
import globals from 'globals';

export default [
	{
		ignores: [
			'dist',
			'.vercel',
			'.astro',
			'src/sanity.types.ts',
			'.agents',
			'.claude',
			'.commandcode',
			'playwright-report',
			'test-results',
		],
	},
	js.configs.recommended,
	...tseslint.configs.recommended,
	...astro.configs['flat/recommended'],
	{ languageOptions: { globals: { ...globals.browser, ...globals.node } } },
];
