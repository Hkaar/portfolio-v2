/** Document types that exist once per dataset; they cannot be duplicated or deleted in the Studio. */
export const SINGLETON_TYPES = ['siteSettings', 'status', 'homePage', 'resume'] as const;

export function isSingletonType(type: string): boolean {
	return (SINGLETON_TYPES as readonly string[]).includes(type);
}
