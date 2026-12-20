import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';

export default defineConfig({
	name: 'portfolio',
	title: 'Hkaar Portfolio',
	projectId: 'yyulf4gn',
	dataset: import.meta.env.PUBLIC_SANITY_DATASET ?? 'development',
	plugins: [structureTool()],
	schema: { types: [] },
});
