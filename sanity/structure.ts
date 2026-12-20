import { orderableDocumentListDeskItem } from '@sanity/orderable-document-list';
import type { StructureResolver } from 'sanity/structure';

const SINGLETON_ITEMS = [
	{ id: 'siteSettings', title: 'Site settings' },
	{ id: 'status', title: 'Status' },
	{ id: 'homePage', title: 'Home page' },
	{ id: 'resume', title: 'Resume' },
];

export const structure: StructureResolver = async (S, context) => {
	const unhandledCount = await context
		.getClient({ apiVersion: '2025-02-19' })
		.fetch<number>('count(*[_type == "contactMessage" && handled != true])');

	return S.list()
		.title('Content')
		.items([
			...SINGLETON_ITEMS.map(({ id, title }) =>
				S.listItem().id(id).title(title).child(S.document().schemaType(id).documentId(id)),
			),
			S.divider(),
			orderableDocumentListDeskItem({
				type: 'project',
				title: 'Projects',
				S,
				context,
			}),
			orderableDocumentListDeskItem({
				type: 'skill',
				title: 'Skills',
				S,
				context,
			}),
			orderableDocumentListDeskItem({
				type: 'skillCategory',
				title: 'Skill categories',
				S,
				context,
			}),
			S.divider(),
			S.documentTypeListItem('experience').title('Experience'),
			S.documentTypeListItem('education').title('Education'),
			S.documentTypeListItem('achievement').title('Achievements'),
			S.documentTypeListItem('organization').title('Organizations'),
			S.documentTypeListItem('testimonial').title('Testimonials'),
			S.documentTypeListItem('post').title('Posts'),
			S.divider(),
			S.listItem()
				.id('inbox')
				.title(unhandledCount > 0 ? `Inbox (${unhandledCount} unhandled)` : 'Inbox')
				.child(
					S.documentTypeList('contactMessage')
						.title('Inbox')
						.defaultOrdering([{ field: 'createdAt', direction: 'desc' }]),
				),
		]);
};
