import { documentInternationalization } from '@sanity/document-internationalization';
import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { schemaTypes } from './sanity/schemas';
import { isSingletonType } from './sanity/singletons';
import { structure } from './sanity/structure';

const dataset = import.meta.env?.PUBLIC_SANITY_DATASET ?? 'development';

const UNDUPLICABLE_ACTIONS: Record<string, true> = { delete: true, duplicate: true };
const NON_CREATABLE_TYPES: Record<string, true> = { contactMessage: true };

export default defineConfig({
	name: 'default',
	title: 'Shava Jaya',
	projectId: 'yyulf4gn',
	dataset,
	basePath: '/studio',
	plugins: [
		structureTool({ structure }),
		documentInternationalization({
			supportedLanguages: [
				{ id: 'en', title: 'English' },
				{ id: 'id', title: 'Indonesian' },
			],
			schemaTypes: ['post'],
		}),
	],
	schema: {
		types: schemaTypes,
	},
	document: {
		actions: (prev, { schemaType }) =>
			isSingletonType(schemaType)
				? prev.filter(({ action }) => !action || !UNDUPLICABLE_ACTIONS[action])
				: prev,
		newDocumentOptions: (prev, { creationContext }) =>
			creationContext.type === 'global'
				? prev.filter(
						({ templateId }) => !isSingletonType(templateId) && !NON_CREATABLE_TYPES[templateId],
					)
				: prev,
	},
});
