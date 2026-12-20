import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import satori from 'satori';
import type { ThemeColors } from './theme/defaults.ts';

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

export type OgCard = {
	title: string;
	subtitle: string;
	brand: string;
	colors: Pick<ThemeColors, 'background' | 'text' | 'mutedText' | 'accent'>;
};

const clip = (text: string, max: number) =>
	text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;

type Style = Record<string, string | number>;
type Child = string | Node;
type Node = { type: 'div'; props: { style: Style; children: Child | Child[] } };

function box(style: Style, children: Child | Child[]): Node {
	return { type: 'div', props: { style: { display: 'flex', ...style }, children } };
}

// Read once per build. Inter Tight is installed via @fontsource (Bold and Medium weights).
let fonts:
	Promise<{ name: string; data: Buffer; weight: 500 | 700; style: 'normal' }[]> | undefined;
function loadFonts() {
	fonts ??= Promise.all([
		readFile(
			join(
				process.cwd(),
				'node_modules/@fontsource/inter-tight/files/inter-tight-latin-700-normal.woff',
			),
		),
		readFile(
			join(
				process.cwd(),
				'node_modules/@fontsource/inter-tight/files/inter-tight-latin-500-normal.woff',
			),
		),
	]).then(([bold, medium]) => [
		{ name: 'Inter Tight', data: bold, weight: 700, style: 'normal' },
		{ name: 'Inter Tight', data: medium, weight: 500, style: 'normal' },
	]);
	return fonts;
}

/** Renders one 1200×630 social card to PNG. Text is clipped, never wrapped past the card. */
export async function renderOgPng(card: OgCard): Promise<Buffer> {
	const { colors } = card;
	const title = clip(card.title, 60);
	const subtitle = clip(card.subtitle, 140);
	const titleSize = title.length > 40 ? 64 : 80;
	const tree = box(
		{
			flexDirection: 'column',
			justifyContent: 'flex-start',
			width: OG_WIDTH,
			height: OG_HEIGHT,
			padding: 72,
			background: colors.background,
			color: colors.text,
			fontFamily: 'Inter Tight',
		},
		[
			box({ alignItems: 'center', fontSize: 28, fontWeight: 500, color: colors.mutedText }, [
				box(
					{ width: 14, height: 14, borderRadius: 7, background: colors.accent, marginRight: 16 },
					[],
				),
				card.brand,
			]),
			box({ flexDirection: 'column', marginTop: 120 }, [
				box(
					{
						fontSize: titleSize,
						fontWeight: 700,
						lineHeight: 1.05,
						letterSpacing: '-0.03em',
					},
					title,
				),
				...(subtitle
					? [
							box(
								{
									marginTop: 28,
									fontSize: 32,
									fontWeight: 500,
									lineHeight: 1.3,
									color: colors.mutedText,
								},
								subtitle,
							),
						]
					: []),
			]),
		],
	);
	// Satori accepts React-like `{ type, props }` objects at runtime; its types expect ReactNode.
	const svg = await satori(tree as unknown as Parameters<typeof satori>[0], {
		width: OG_WIDTH,
		height: OG_HEIGHT,
		fonts: await loadFonts(),
	});
	return new Resvg(svg, { fitTo: { mode: 'width', value: OG_WIDTH } }).render().asPng();
}
