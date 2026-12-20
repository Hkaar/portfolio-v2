import { achievement } from './documents/achievement';
import { contactMessage } from './documents/contactMessage';
import { education } from './documents/education';
import { experience } from './documents/experience';
import { organization } from './documents/organization';
import { post } from './documents/post';
import { project } from './documents/project';
import { skill } from './documents/skill';
import { skillCategory } from './documents/skillCategory';
import { testimonial } from './documents/testimonial';
import { imageWithAlt } from './objects/imageWithAlt';
import { heroMedia } from './objects/heroMedia';
import { link } from './objects/link';
import { localeBlock } from './objects/localeBlock';
import { localeString } from './objects/localeString';
import { localeText } from './objects/localeText';
import { logoPair } from './objects/logoPair';
import { metric } from './objects/metric';
import {
	beforeAfterBlock,
	calloutBlock,
	codeBlock,
	galleryBlock,
	imageBlock,
	metricRowBlock,
	portableText,
} from './objects/portableText';
import { seo } from './objects/seo';
import { theme } from './objects/theme';
import { themeColors } from './objects/themeColors';
import { aboutSection } from './sections/aboutSection';
import { achievementsSection } from './sections/achievementsSection';
import { contactCtaSection } from './sections/contactCtaSection';
import { educationSection } from './sections/educationSection';
import { experienceSection } from './sections/experienceSection';
import { featuredProjectsSection } from './sections/featuredProjectsSection';
import { githubSection } from './sections/githubSection';
import { heroSection } from './sections/heroSection';
import { latestPostsSection } from './sections/latestPostsSection';
import { logosSection } from './sections/logosSection';
import { skillsSection } from './sections/skillsSection';
import { statsSection } from './sections/statsSection';
import { statusSection } from './sections/statusSection';
import { testimonialsSection } from './sections/testimonialsSection';
import { homePage } from './singletons/homePage';
import { resume } from './singletons/resume';
import { siteSettings } from './singletons/siteSettings';
import { status } from './singletons/status';

export const schemaTypes = [
	// objects
	localeString,
	localeText,
	localeBlock,
	link,
	seo,
	metric,
	imageWithAlt,
	logoPair,
	portableText,
	imageBlock,
	galleryBlock,
	codeBlock,
	calloutBlock,
	metricRowBlock,
	beforeAfterBlock,
	heroMedia,
	themeColors,
	theme,
	// home page sections
	heroSection,
	statusSection,
	aboutSection,
	featuredProjectsSection,
	logosSection,
	statsSection,
	skillsSection,
	experienceSection,
	educationSection,
	achievementsSection,
	githubSection,
	testimonialsSection,
	latestPostsSection,
	contactCtaSection,
	// singletons
	siteSettings,
	status,
	homePage,
	resume,
	// documents
	project,
	skill,
	skillCategory,
	experience,
	education,
	achievement,
	organization,
	testimonial,
	post,
	contactMessage,
];
