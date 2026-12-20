import { EnvelopeIcon } from '@sanity/icons/Envelope';
import { defineField, defineType } from 'sanity';

export const contactMessage = defineType({
	name: 'contactMessage',
	title: 'Contact message',
	type: 'document',
	icon: EnvelopeIcon,
	fields: [
		defineField({
			name: 'name',
			title: 'Name',
			type: 'string',
			readOnly: true,
		}),
		defineField({
			name: 'email',
			title: 'Email',
			type: 'string',
			readOnly: true,
		}),
		defineField({
			name: 'message',
			title: 'Message',
			type: 'text',
			rows: 6,
			readOnly: true,
		}),
		defineField({
			name: 'createdAt',
			title: 'Received at',
			type: 'datetime',
			readOnly: true,
		}),
		defineField({
			name: 'handled',
			title: 'Handled',
			type: 'boolean',
			initialValue: false,
		}),
		defineField({
			name: 'notes',
			title: 'Private notes',
			type: 'text',
			rows: 3,
		}),
	],
	orderings: [
		{
			title: 'Received, newest first',
			name: 'createdAtDesc',
			by: [{ field: 'createdAt', direction: 'desc' }],
		},
	],
	preview: {
		select: { title: 'name', subtitle: 'email', handled: 'handled' },
		prepare: ({ title, subtitle, handled }) => ({
			title: title ?? 'Anonymous',
			subtitle: `${handled ? '✓ ' : ''}${subtitle ?? ''}`,
		}),
	},
});
