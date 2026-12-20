import { describe, expect, it } from 'vitest';
import { contactSchema } from '../src/lib/contact/schema.ts';

const valid = {
	name: '  Ada  ',
	email: 'ada@example.com',
	message: 'Hello there, a short note.',
	locale: 'id',
	turnstileToken: 'abc',
};

describe('contactSchema', () => {
	it('accepts a valid message and trims text fields', () => {
		const result = contactSchema.parse(valid);
		expect(result.name).toBe('Ada');
		expect(result.website).toBe('');
	});

	it('rejects a message shorter than 10 characters after trimming', () => {
		expect(contactSchema.safeParse({ ...valid, message: '   short  ' }).success).toBe(false);
	});

	it('rejects a malformed email', () => {
		expect(contactSchema.safeParse({ ...valid, email: 'ada@' }).success).toBe(false);
	});

	it('rejects a filled honeypot field', () => {
		expect(contactSchema.safeParse({ ...valid, website: 'https://spam.example' }).success).toBe(
			false,
		);
	});

	it('rejects an unknown locale and a missing Turnstile token', () => {
		expect(contactSchema.safeParse({ ...valid, locale: 'fr' }).success).toBe(false);
		expect(contactSchema.safeParse({ ...valid, turnstileToken: '' }).success).toBe(false);
	});
});
