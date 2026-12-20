import { defineQuery } from 'groq';

export const siteSettingsQuery = defineQuery(`*[_type == "siteSettings"][0]{
	name, title, tagline, shortBio, avatar, location, timezone, email, socials, defaultSeo, theme
}`);

export const statusQuery = defineQuery(`*[_type == "status"][0]{
	availability, headline, currentlyBuilding, currentlyLearning, basedIn, updatedAt
}`);

export const homePageQuery = defineQuery(`*[_type == "homePage"][0]`);
