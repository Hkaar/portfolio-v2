import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { z } from 'zod';
import { ArrowRight, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FilterPopover } from '@/components/ui/filter-popover';
import { Input } from '@/components/ui/input';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { masonry } from '../../lib/masonry.ts';

export type FilterCover = {
	src: string;
	srcSet: string;
	sizes: string;
	width: number;
	height: number;
	alt: string;
	objectPosition: string;
};

export type FilterCard = {
	id: string;
	href: string;
	title: string;
	summary: string;
	type: string | null;
	typeLabel: string | null;
	role: string | null;
	year: number | null;
	skills: { slug: string; name: string }[];
	cover: FilterCover | null;
};

export type FilterLabels = {
	typeLabel: string;
	skillLabel: string;
	all: string;
	resultCount: string;
	empty: string;
	clear: string;
	view: string;
	search: string;
	searchPlaceholder: string;
	filters: string;
	types: Record<string, string>;
};

type Props = {
	projects: FilterCard[];
	labels: FilterLabels;
	/** Ids of the cards on this route page; shown while no search or filter is active. */
	pageIds: string[];
	/** Pager, rendered under the list only while no search or filter is active. */
	children?: ReactNode;
};

const TYPES = ['product', 'client', 'side', 'school'] as const;
const ALL = 'all';

/** Same look as the blog tag pills (TagList.astro). */
const PILL =
	'rounded-full bg-card font-normal shadow-none hover:bg-muted hover:text-foreground data-[state=on]:bg-foreground data-[state=on]:text-background';

// Query params come from the URL, so they are untrusted: anything unknown falls back to "all".
const typeParam = z.enum([ALL, ...TYPES]).catch(ALL);
const skillParam = z.string().catch(ALL);

function readParams(): { type: string; skill: string; q: string } {
	const params = new URLSearchParams(window.location.search);
	return {
		type: typeParam.parse(params.get('type') ?? ALL),
		skill: skillParam.parse(params.get('skill') ?? ALL),
		q: params.get('q') ?? '',
	};
}

/** True when the trimmed, lowercased query is empty or appears in any searchable project field. */
function matches(project: FilterCard, query: string): boolean {
	const needle = query.trim().toLowerCase();
	if (!needle) return true;
	return [
		project.title,
		project.summary,
		project.role,
		project.typeLabel,
		...project.skills.map((s) => s.name),
	].some((field) => field?.toLowerCase().includes(needle));
}

/** Module level, so the ref is stable. React types allow `null` here, but never send it to a ref that
 * returns a cleanup. */
const masonryRef = (list: HTMLUListElement | null) => (list ? masonry(list) : undefined);

export default function ProjectFilter({ projects, labels, pageIds, children }: Props) {
	const [type, setType] = useState(ALL);
	const [skill, setSkill] = useState(ALL);
	const [query, setQuery] = useState('');

	// Read the URL after mount: server markup shows every project, so hydration matches.
	useEffect(() => {
		const params = readParams();
		setType(params.type);
		setSkill(params.skill);
		setQuery(params.q);
	}, []);

	const types = useMemo(
		() => TYPES.filter((value) => projects.some((project) => project.type === value)),
		[projects],
	);

	const skills = useMemo(() => {
		const bySlug = new Map<string, string>();
		for (const project of projects) {
			for (const item of project.skills) bySlug.set(item.slug, item.name);
		}
		return [...bySlug].sort((a, b) => a[1].localeCompare(b[1]));
	}, [projects]);

	const filtered = useMemo(
		() =>
			projects.filter(
				(project) =>
					(type === ALL || project.type === type) &&
					(skill === ALL || project.skills.some((item) => item.slug === skill)) &&
					matches(project, query),
			),
		[projects, type, skill, query],
	);

	// No search or filter: show the route page. Otherwise show every match, across all pages.
	const filtering = type !== ALL || skill !== ALL || query.trim() !== '';
	const pageSet = useMemo(() => new Set(pageIds), [pageIds]);
	const visible = filtering ? filtered : projects.filter((project) => pageSet.has(project.id));

	// Writes the choice into the URL so a filtered view can be shared and survives reload.
	function update(next: { type: string; skill: string; q: string }) {
		const params = new URLSearchParams();
		if (next.type !== ALL) params.set('type', next.type);
		if (next.skill !== ALL) params.set('skill', next.skill);
		if (next.q) params.set('q', next.q);
		const search = params.toString();
		window.history.replaceState(
			window.history.state,
			'',
			`${window.location.pathname}${search ? `?${search}` : ''}`,
		);
		setType(next.type);
		setSkill(next.skill);
		setQuery(next.q);
	}

	const clear = () => update({ type: ALL, skill: ALL, q: '' });
	const activeCount = (type !== ALL ? 1 : 0) + (skill !== ALL ? 1 : 0);
	const count = labels.resultCount
		.replace('{count}', String(visible.length))
		.replace('{total}', String(projects.length));

	return (
		<div className="flex flex-col gap-8">
			<div className="flex flex-col gap-4">
				<div className="flex gap-3">
					<div className="relative flex-1">
						<Search
							aria-hidden
							className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
						/>
						<Input
							type="search"
							aria-label={labels.search}
							placeholder={labels.searchPlaceholder}
							className="h-11 pl-9"
							value={query}
							onChange={(event) => update({ type, skill, q: event.target.value })}
						/>
					</div>
					<FilterPopover id="project-filters" label={labels.filters} activeCount={activeCount}>
						<div className="flex flex-col gap-3">
							<p id="project-filter-type" className="text-sm text-muted-foreground">
								{labels.typeLabel}
							</p>
							<ToggleGroup
								type="single"
								variant="outline"
								spacing={2}
								value={type}
								aria-labelledby="project-filter-type"
								onValueChange={(value) => update({ type: value || ALL, skill, q: query })}
								className="flex-wrap"
							>
								<ToggleGroupItem value={ALL} className={PILL}>
									{labels.all}
								</ToggleGroupItem>
								{types.map((value) => (
									<ToggleGroupItem key={value} value={value} className={PILL}>
										{labels.types[value] ?? value}
									</ToggleGroupItem>
								))}
							</ToggleGroup>
						</div>
						{skills.length > 0 && (
							<div className="flex flex-col gap-3">
								<p id="project-filter-skill" className="text-sm text-muted-foreground">
									{labels.skillLabel}
								</p>
								<ToggleGroup
									type="single"
									variant="outline"
									spacing={2}
									value={skill}
									aria-labelledby="project-filter-skill"
									onValueChange={(value) => update({ type, skill: value || ALL, q: query })}
									className="flex-wrap"
								>
									<ToggleGroupItem value={ALL} className={PILL}>
										{labels.all}
									</ToggleGroupItem>
									{skills.map(([slug, name]) => (
										<ToggleGroupItem key={slug} value={slug} className={PILL}>
											{name}
										</ToggleGroupItem>
									))}
								</ToggleGroup>
							</div>
						)}
					</FilterPopover>
				</div>
				<p className="text-sm text-muted-foreground" aria-live="polite">
					{count}
				</p>
			</div>

			{visible.length === 0 ? (
				<div className="flex flex-col items-start gap-4 rounded-panel border border-border bg-card p-8">
					<p className="text-muted-foreground">{labels.empty}</p>
					<Button variant="outline" onClick={clear}>
						{labels.clear}
					</Button>
				</div>
			) : (
				<ul ref={masonryRef} className="grid items-start gap-6 md:grid-cols-2">
					{visible.map((project, index) => {
						const meta = [project.typeLabel, project.role, project.year]
							.filter(Boolean)
							.join(' · ');
						return (
							<li key={project.id}>
								<article className="flex flex-col gap-5 rounded-panel border border-border bg-card p-6 md:p-8">
									{project.cover && (
										<img
											src={project.cover.src}
											srcSet={project.cover.srcSet}
											sizes={project.cover.sizes}
											width={project.cover.width}
											height={project.cover.height}
											alt={project.cover.alt}
											style={{ objectPosition: project.cover.objectPosition }}
											loading={index === 0 ? 'eager' : 'lazy'}
											fetchPriority={index === 0 ? 'high' : 'auto'}
											decoding="async"
											data-load={index === 0 ? undefined : ''}
											className="w-full rounded-lg object-cover"
										/>
									)}
									<div className="flex flex-col gap-3">
										{meta && <p className="text-sm text-muted-foreground">{meta}</p>}
										<h3 className="font-display text-h3 text-card-foreground">
											<a href={project.href} className="hover:underline">
												{project.title}
											</a>
										</h3>
										{project.summary && <p className="text-muted-foreground">{project.summary}</p>}
									</div>
									{project.skills.length > 0 && (
										<ul className="flex flex-wrap gap-2">
											{project.skills.map((item) => (
												<li
													key={item.slug}
													className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground"
												>
													{item.name}
												</li>
											))}
										</ul>
									)}
									<div className="pt-2">
										<Button asChild>
											<a href={project.href} aria-label={`${labels.view}: ${project.title}`}>
												{labels.view}
												<ArrowRight aria-hidden="true" />
											</a>
										</Button>
									</div>
								</article>
							</li>
						);
					})}
				</ul>
			)}
			{!filtering && children}
		</div>
	);
}
