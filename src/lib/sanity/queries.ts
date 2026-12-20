import { defineQuery } from 'groq';

export const siteSettingsQuery = defineQuery(`*[_type == "siteSettings"][0]{
	name, title, tagline, shortBio, avatar, location, timezone, email, socials, defaultSeo, theme
}`);

/** Published posts in one language, newest first. Bodies are fetched per post, not here. */
export const postListQuery =
	defineQuery(`*[_type == "post" && language == $locale && defined(slug.current)] | order(publishedAt desc){
	_id, "slug": slug.current, title, excerpt, publishedAt, tags,
	"cover": cover{ "alt": alt{en, id}, "image": image{asset, hotspot, crop, "dims": asset->metadata.dimensions} }
}`);

/** Slugs of the other-language versions of a post, linked through its translation.metadata. */
export const postTranslationsQuery = defineQuery(
	`*[_type == "translation.metadata" && references($id)][0].translations[].value->{ language, "slug": slug.current }`,
);

/**
 * The whole home page in one request. Disabled sections are dropped here; each section type
 * projects only its own fields. `$locale` selects posts. Mappers decide what renders.
 */
export const homePageQuery = defineQuery(`*[_id == "homePage"][0]{
	seo,
	"status": *[_type == "status"][0]{
		availability, headline{en, id}, currentlyBuilding{en, id}, currentlyLearning{en, id}, basedIn, updatedAt
	},
	"sections": sections[enabled != false]{
		_key, _type, anchorId, "heading": heading{en, id},
		_type == "heroSection" => {
			"media": media{
				type, overlay,
				"image": image{ "alt": alt{en, id}, "image": image{asset, hotspot, crop, "dims": asset->metadata.dimensions} },
				"imageLight": imageLight{asset, hotspot, crop, "dims": asset->metadata.dimensions},
				"video": video{
					"mp4": mp4.asset->url,
					"webm": webm.asset->url,
					"poster": poster{ "alt": alt{en, id}, "image": image{asset, hotspot, crop, "dims": asset->metadata.dimensions} }
				}
			},
			"showreelUrl": showreelUrl,
			"showreelFileUrl": showreelFile.asset->url
		},
		_type == "aboutSection" => {
			"ctaLabel": ctaLabel{en, id}
		},
		_type == "featuredProjectsSection" => {
			layout, limit,
			"picked": projects[]->{
				_id, "slug": slug.current, title{en, id}, summary{en, id}, type, role{en, id}, year, featured,
				"cover": cover{ "alt": alt{en, id}, "image": image{asset, hotspot, crop, "dims": asset->metadata.dimensions} },
				"stack": stack[]->{ _id, name, "slug": slug.current }
			},
			"featured": *[_type == "project" && featured == true] | order(orderRank) {
				_id, "slug": slug.current, title{en, id}, summary{en, id}, type, role{en, id}, year, featured,
				"cover": cover{ "alt": alt{en, id}, "image": image{asset, hotspot, crop, "dims": asset->metadata.dimensions} },
				"stack": stack[]->{ _id, name, "slug": slug.current }
			}
		},
		_type == "logosSection" => {
			"items": *[_type == "organization" && showInLogoGrid == true] | order(name asc) {
				_id, name, url,
				"light": logo.light{asset, hotspot, crop, "dims": asset->metadata.dimensions},
				"dark": logo.dark{asset, hotspot, crop, "dims": asset->metadata.dimensions}
			}
		},
		_type == "statsSection" => {
			mode,
			"metrics": metrics[]{ value, label{en, id} },
			"computed": {
				"shipped": count(*[_type == "project"]),
				"firstStart": *[_type == "experience"] | order(startDate asc)[0].startDate
			}
		},
		_type == "skillsSection" => {
			onlyFeatured,
			"groups": *[_type == "skillCategory"] | order(orderRank) {
				_id, title{en, id},
				"skills": *[_type == "skill" && references(^._id)] | order(orderRank) {
					_id, name, "slug": slug.current, featured, years, note{en, id}
				}
			}
		},
		_type == "experienceSection" => {
			limit,
			"items": *[_type == "experience"] | order(startDate desc) {
				_id, role{en, id}, "company": company->{ name }, location, startDate, endDate, bullets[]{en, id}
			}
		},
		_type == "educationSection" => {
			limit,
			"items": *[_type == "education"] | order(startYear desc) {
				_id, degree{en, id}, "institution": institution->{ name }, startYear, endYear, note{en, id}
			}
		},
		_type == "achievementsSection" => {
			limit,
			"items": *[_type == "achievement"] | order(date desc) {
				_id, title{en, id}, issuer, date, description{en, id},
				"link": link{ "label": label{en, id}, url }
			}
		},
		_type == "testimonialsSection" => {
			"items": *[_type == "testimonial" && published == true] | order(_createdAt desc) {
				_id, quote{en, id}, author, authorRole{en, id}, "organization": organization->{ name },
				"avatar": avatar{ "alt": alt{en, id}, "image": image{asset, hotspot, crop, "dims": asset->metadata.dimensions} }
			}
		},
		_type == "latestPostsSection" => {
			limit,
			"items": *[_type == "post" && language == $locale] | order(publishedAt desc) {
				_id, "slug": slug.current, title, excerpt, publishedAt,
				"cover": cover{ "alt": alt{en, id}, "image": image{asset, hotspot, crop, "dims": asset->metadata.dimensions} }
			}
		},
		_type == "contactCtaSection" => {
			"text": text{en, id},
			"buttonLabel": buttonLabel{en, id}
		},
		_type == "githubSection" => {
			"username": username,
			"showLanguages": showLanguages
		}
	}
}`);

const EXPERIENCE_ITEMS = `*[_type == "experience"] | order(startDate desc) {
	_id, role{en, id}, "company": company->{ name }, location, startDate, endDate, bullets[]{en, id}
}`;

const EDUCATION_ITEMS = `*[_type == "education"] | order(startYear desc) {
	_id, degree{en, id}, "institution": institution->{ name }, startYear, endYear, note{en, id}
}`;

const ACHIEVEMENT_ITEMS = `*[_type == "achievement"] | order(date desc) {
	_id, title{en, id}, issuer, date, description{en, id},
	"link": link{ "label": label{en, id}, url }
}`;

const SKILL_GROUPS = `*[_type == "skillCategory"] | order(orderRank) {
	_id, title{en, id},
	"skills": *[_type == "skill" && references(^._id)] | order(orderRank) {
		_id, name, "slug": slug.current, featured, years, note{en, id}
	}
}`;

/** Long bio, avatar and the CV sections for `/about`. `longBio` is raw Portable Text per locale. */
export const aboutPageQuery = defineQuery(`*[_type == "siteSettings"][0]{
	name, title{en, id}, tagline{en, id}, shortBio{en, id}, location, email, socials,
	longBio{en, id},
	"avatar": avatar{ "alt": alt{en, id}, "image": image{asset, hotspot, crop, "dims": asset->metadata.dimensions} },
	"experience": ${EXPERIENCE_ITEMS},
	"education": ${EDUCATION_ITEMS},
	"achievements": ${ACHIEVEMENT_ITEMS},
	"skillGroups": ${SKILL_GROUPS}
}`);

/** Everything the print resume and its PDF need, in one request. `includeSections` filters in the model. */
export const resumeQuery = defineQuery(`{
	"settings": *[_type == "siteSettings"][0]{
		name, title{en, id}, shortBio{en, id}, location, email, socials
	},
	"resume": *[_type == "resume"][0]{
		useOverride, includeSections,
		"overrideFile": overrideFile{ "en": en.asset->url, "id": id.asset->url }
	},
	"experience": ${EXPERIENCE_ITEMS},
	"education": ${EDUCATION_ITEMS},
	"achievements": ${ACHIEVEMENT_ITEMS},
	"skills": ${SKILL_GROUPS},
	"projects": *[_type == "project"] | order(orderRank) {
		_id, "slug": slug.current, title{en, id}, summary{en, id}, role{en, id}, year,
		"stack": stack[]->{ _id, name, "slug": slug.current }
	}
}`);

/** A localized image with alt text; `dims` lets `imageProps` build srcsets without a ratio. */
const PICTURE = `{ "alt": alt{en, id}, "image": image{asset, hotspot, crop, "dims": asset->metadata.dimensions} }`;

/** Card fields shared by the project list and the case-study header. */
const PROJECT_CARD = `_id, "slug": slug.current, title{en, id}, summary{en, id}, type, role{en, id}, year, featured,
	"cover": cover${PICTURE},
	"stack": stack[]->{ _id, name, "slug": slug.current }`;

/** Portable Text per locale, with the images and captions of custom blocks resolved. */
const PROJECT_BODY_BLOCKS = `[]{
	...,
	_type == "imageBlock" => { "caption": caption{en, id}, "picture": image${PICTURE} },
	_type == "galleryBlock" => { "pictures": images[]${PICTURE} },
	_type == "beforeAfterBlock" => { "caption": caption{en, id}, "beforePicture": before${PICTURE}, "afterPicture": after${PICTURE} },
	_type == "metricRowBlock" => { "items": metrics[]{ value, label{en, id} } }
}`;

/** One post with its full body. Shares the project body projection so image blocks resolve. */
export const postDetailQuery =
	defineQuery(`*[_type == "post" && language == $locale && slug.current == $slug][0]{
	_id, "slug": slug.current, title, excerpt, publishedAt, tags,
	"cover": cover${PICTURE},
	"body": body${PROJECT_BODY_BLOCKS}
}`);

/** Every project in curated order, for `/projects` and its type and skill filters. */
export const projectsQuery =
	defineQuery(`*[_type == "project" && defined(slug.current)] | order(orderRank){
	${PROJECT_CARD}
}`);

/** One case study by slug, with its full body, gallery, links and metrics. */
export const projectBySlugQuery = defineQuery(`*[_type == "project" && slug.current == $slug][0]{
	${PROJECT_CARD},
	"company": company->{ name },
	"heroVideo": heroVideo.asset->url,
	"gallery": gallery[]${PICTURE},
	"links": links[]{ "label": label{en, id}, url, kind },
	"metrics": metrics[]{ value, label{en, id} },
	"body": body{ "en": en${PROJECT_BODY_BLOCKS}, "id": id${PROJECT_BODY_BLOCKS} },
	"seo": seo{ title, description }
}`);

/** Slug and title of every project in order: previous/next links and static paths. */
export const projectNavQuery =
	defineQuery(`*[_type == "project" && defined(slug.current)] | order(orderRank){
	"slug": slug.current, title{en, id}
}`);
