import { renderToBuffer } from '@react-pdf/renderer';
import { DEFAULT_LOCALE, type Locale } from '../i18n/index.ts';
import { ResumeDocument } from '../pdf/ResumeDocument.tsx';
import { buildResumeModel, type ResumeData } from './model.ts';

export type ResumePdfOptions = {
	/** Reads the `resume` document and its sections. Injected so tests run without Sanity. */
	load: () => Promise<ResumeData>;
	/** Absolute site URL for project links in the generated PDF. */
	site?: URL;
	/** Injected for tests. Defaults to the global `fetch`. */
	fetch?: typeof fetch;
};

/**
 * The uploaded override when `useOverride` is on (the locale's file, else English), otherwise
 * a PDF rendered from the same model the print page uses.
 */
export async function getResumePdf(
	locale: Locale,
	options: ResumePdfOptions,
): Promise<ArrayBuffer> {
	const data = await options.load();
	const override = data.resume?.useOverride ? overrideUrl(data, locale) : null;
	if (override) {
		const response = await (options.fetch ?? fetch)(override);
		if (!response.ok) {
			throw new Error(
				`[resume] could not fetch the uploaded ${locale} resume PDF (HTTP ${response.status}) from ${override}`,
			);
		}
		return response.arrayBuffer();
	}
	if (data.resume?.useOverride) {
		console.warn(
			`[resume] useOverride is on but no uploaded PDF exists for "${locale}" or "${DEFAULT_LOCALE}" — generating the PDF instead`,
		);
	}

	const model = buildResumeModel(data, locale, options.site);
	const buffer = await renderToBuffer(ResumeDocument({ model }));
	return buffer.buffer.slice(
		buffer.byteOffset,
		buffer.byteOffset + buffer.byteLength,
	) as ArrayBuffer;
}

/** Locale file first; an empty Indonesian slot falls back to the English file. */
function overrideUrl(data: ResumeData, locale: Locale): string | null {
	const files = data.resume?.overrideFile;
	return files?.[locale] || files?.[DEFAULT_LOCALE] || null;
}
