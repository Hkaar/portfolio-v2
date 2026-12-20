export type ThemeColors = {
	background: string;
	surface: string;
	text: string;
	mutedText: string;
	accent: string;
	accentContrast: string;
	border: string;
};

export type ThemeSettings = {
	defaultMode: 'dark' | 'light' | 'system';
	dark: ThemeColors;
	light: ThemeColors;
	displayFont: 'inter-tight' | 'space-grotesk' | 'manrope';
	bodyFont: 'inter' | 'dm-sans' | 'ibm-plex-sans';
	radius: 'sm' | 'md' | 'lg';
	motionIntensity: 'full' | 'reduced';
};

export const LIGHT_COLORS: ThemeColors = {
	background: '#f9f8f5',
	surface: '#ffffff',
	text: '#0a0a0a',
	mutedText: '#5c5c57',
	accent: '#ff3d1f',
	accentContrast: '#0a0a0a',
	border: '#e3e1da',
};

export const DARK_COLORS: ThemeColors = {
	background: '#0a0a0a',
	surface: '#161616',
	text: '#f5f4ef',
	mutedText: '#a3a29b',
	accent: '#ff5a3c',
	accentContrast: '#0a0a0a',
	border: '#2a2a28',
};

export const DEFAULT_THEME: ThemeSettings = {
	defaultMode: 'system',
	dark: DARK_COLORS,
	light: LIGHT_COLORS,
	displayFont: 'inter-tight',
	bodyFont: 'inter',
	radius: 'md',
	motionIntensity: 'full',
};
