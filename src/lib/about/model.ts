import { t, tBlock, type Locale, type LocalizedField } from '../i18n/index.ts';
import type { RawBodyBlock } from '../projects/model.ts';
import {
	mapAchievements,
	mapEducation,
	mapExperience,
	mapSkills,
	mapStatus,
	type RawAltImage,
	type RawStatus,
} from '../sanity/mappers.ts';

/** Raw `aboutPageQuery` result. `longBio` holds Portable Text blocks per locale. */
export type AboutPageData = {
	name: string | null;
	alias: string | null;
	title: LocalizedField;
	tagline: LocalizedField;
	shortBio: LocalizedField;
	location: string | null;
	email: string | null;
	socials: { platform: string | null; url: string | null }[] | null;
	longBio: { en?: readonly RawBodyBlock[] | null; id?: readonly RawBodyBlock[] | null } | null;
	avatar: RawAltImage;
	experience: Parameters<typeof mapExperience>[0]['items'];
	education: Parameters<typeof mapEducation>[0]['items'];
	achievements: Parameters<typeof mapAchievements>[0]['items'];
	skillGroups: Parameters<typeof mapSkills>[0]['groups'];
	status: RawStatus;
};

/** Everything `/about` renders, already localized. Empty sections are null. */
export type AboutPage = {
	name: string;
	alias: string | null;
	title: string | null;
	tagline: string | null;
	bio: string | null;
	longBio: readonly RawBodyBlock[] | null;
	location: string | null;
	email: string | null;
	socials: { platform: string; url: string }[];
	avatar: RawAltImage;
	experience: ReturnType<typeof mapExperience>;
	education: ReturnType<typeof mapEducation>;
	achievements: ReturnType<typeof mapAchievements>;
	skills: ReturnType<typeof mapSkills>;
	status: ReturnType<typeof mapStatus>;
};

export function buildAboutPage(data: AboutPageData, locale: Locale): AboutPage {
	return {
		name: data.name ?? '',
		alias: data.alias?.trim() || null,
		title: t(data.title, locale).trim() || null,
		tagline: t(data.tagline, locale).trim() || null,
		bio: t(data.shortBio, locale).trim() || null,
		longBio: tBlock(data.longBio, locale),
		location: data.location,
		email: data.email,
		socials: (data.socials ?? []).flatMap((s) =>
			s.url ? [{ platform: s.platform ?? 'other', url: s.url }] : [],
		),
		avatar: data.avatar,
		experience: mapExperience({ items: data.experience }, locale),
		education: mapEducation({ items: data.education }, locale),
		achievements: mapAchievements({ items: data.achievements }, locale),
		skills: mapSkills({ groups: data.skillGroups }, locale),
		status: mapStatus(data.status, locale),
	};
}
