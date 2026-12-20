import { defineCliConfig } from 'sanity/cli';

try {
	process.loadEnvFile('.env');
} catch {
	// no .env file; rely on the process environment
}

export default defineCliConfig({
	api: {
		projectId: 'yyulf4gn',
		dataset: process.env.PUBLIC_SANITY_DATASET ?? 'development',
	},
	typegen: {
		path: './src/**/*.{ts,tsx,astro}',
		schema: 'schema.json',
		generates: './src/sanity.types.ts',
	},
});
