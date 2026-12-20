import { defineField } from 'sanity';
import { defineSection } from './common';

const SHOWREEL_HOSTS = [
	'youtube.com',
	'www.youtube.com',
	'youtu.be',
	'vimeo.com',
	'player.vimeo.com',
];

export const heroSection = defineSection('heroSection', 'Hero', [
	defineField({ name: 'media', title: 'Media', type: 'heroMedia' }),
	defineField({
		name: 'showreelFile',
		title: 'Showreel (uploaded video)',
		type: 'file',
		options: { accept: 'video/*' },
	}),
	defineField({
		name: 'showreelUrl',
		title: 'Showreel (YouTube or Vimeo URL)',
		type: 'url',
		validation: (rule) =>
			rule.uri({ scheme: ['https'] }).custom((value) => {
				if (!value) return true;
				const { hostname } = new URL(value);
				return SHOWREEL_HOSTS.includes(hostname) ? true : 'Use a YouTube or Vimeo URL';
			}),
	}),
]);
