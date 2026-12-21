import { createImageUrlBuilder } from '@sanity/image-url';
import { SANITY_CONFIG } from './client.ts';

const builder = createImageUrlBuilder(SANITY_CONFIG);

export type ImageSource = {
	asset: { _ref: string };
	hotspot?: { x: number; y: number } | null;
	dims?: { width: number; height: number } | null;
};

export type ImageOptions = {
	/** Pixel widths to offer in srcset. Each entry is a rendered width, not a device multiplier. */
	widths: readonly number[];
	/** The `sizes` attribute, e.g. "(min-width: 768px) 50vw, 100vw". */
	sizes: string;
	/** width / height. Falls back to the asset's stored dimensions when omitted. */
	ratio?: number;
};

export type ImageProps = {
	src: string;
	srcset: string;
	sizes: string;
	width: number;
	height: number;
	objectPosition: string;
};

/** One resized, auto-format URL, for places that take a single image (JSON-LD). */
export function imageUrl(image: Pick<ImageSource, 'asset'>, width: number): string {
	return builder.image(image).width(width).auto('format').fit('max').url();
}

/** Props for an `<img>` that serves Sanity's resized, auto-format variants. */
export function imageProps(image: ImageSource, options: ImageOptions): ImageProps {
	const ratio = options.ratio ?? (image.dims ? image.dims.width / image.dims.height : undefined);
	if (ratio === undefined) {
		throw new Error(`Image ${image.asset._ref} needs a ratio or projected dims.`);
	}
	const widest = Math.max(...options.widths);
	const hotspot = image.hotspot ?? { x: 0.5, y: 0.5 };
	return {
		src: imageUrl(image, widest),
		srcset: options.widths.map((width) => `${imageUrl(image, width)} ${width}w`).join(', '),
		sizes: options.sizes,
		width: widest,
		height: Math.round(widest / ratio),
		objectPosition: `${Math.round(hotspot.x * 100)}% ${Math.round(hotspot.y * 100)}%`,
	};
}
