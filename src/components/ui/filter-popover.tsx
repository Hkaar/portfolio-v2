import type { ReactNode } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';

type Props = {
	/** Unique on the page: it connects the button to the popover. */
	id: string;
	label: string;
	/** Shown as a badge on the button, because the choices are hidden while the popover is closed. */
	activeCount: number;
	children?: ReactNode;
};

/**
 * Filter button with a dropdown. It uses the native Popover API, so opening, Esc, outside clicks and
 * focus return need no script. It also works as static markup in an Astro page, without an island.
 * Browsers without CSS anchor positioning show the popover in the middle of the screen.
 */
export function FilterPopover({ id, label, activeCount, children }: Props) {
	return (
		<>
			<Button
				type="button"
				variant="outline"
				className="ml-auto h-11 [anchor-name:--filters]"
				popoverTarget={id}
			>
				<SlidersHorizontal aria-hidden />
				{label}
				{activeCount > 0 && (
					<span className="ml-1 rounded-full bg-primary px-2 text-xs text-primary-foreground">
						{activeCount}
					</span>
				)}
			</Button>
			{/* No flex or grid here: a display class would override the closed state (display: none). */}
			<div
				id={id}
				popover="auto"
				role="group"
				aria-label={label}
				data-lenis-prevent
				className="m-auto max-h-[min(28rem,70dvh)] w-[min(24rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain rounded-panel border border-border bg-background p-5 text-foreground opacity-0 shadow-2xl transition-[opacity,overlay,display] transition-discrete duration-200 [position-anchor:--filters] open:opacity-100 motion-reduce:transition-none starting:open:opacity-0 supports-[position-area:bottom]:inset-auto supports-[position-area:bottom]:mx-0 supports-[position-area:bottom]:my-2 supports-[position-area:bottom]:[position-area:bottom_span-left] supports-[position-area:bottom]:[position-try-fallbacks:flip-block]"
			>
				<div className="flex flex-col gap-6">{children}</div>
			</div>
		</>
	);
}
