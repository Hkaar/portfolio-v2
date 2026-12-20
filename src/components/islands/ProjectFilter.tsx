import { useEffect, useMemo, useState } from 'react';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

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
	types: Record<string, string>;
};

type Props = { projects: FilterCard[]; labels: FilterLabels };

const TYPES = ['product', 'client', 'side', 'school'] as const;
const ALL = 'all';

// Query params come from the URL, so they are untrusted: anything unknown falls back to "all".
const typeParam = z.enum([ALL, ...TYPES]).catch(ALL);
const skillParam = z.string().catch(ALL);

function readParams(): { type: string; skill: string } {
	const params = new URLSearchParams(window.location.search);
	return {
		type: typeParam.parse(params.get('type') ?? ALL),
		skill: skillParam.parse(params.get('skill') ?? ALL),
	};
}

export default function ProjectFilter({ projects, labels }: Props) {
	const [type, setType] = useState(ALL);
	const [skill, setSkill] = useState(ALL);

	// Read the URL after mount: server markup shows every project, so hydration matches.
	useEffect(() => {
		const params = readParams();
		setType(params.type);
		setSkill(params.skill);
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
					(skill === ALL || project.skills.some((item) => item.slug === skill)),
			),
		[projects, type, skill],
	);

	// Writes the choice into the URL so a filtered view can be shared and survives reload.
	function update(next: { type: string; skill: string }) {
		const params = new URLSearchParams();
		if (next.type !== ALL) params.set('type', next.type);
		if (next.skill !== ALL) params.set('skill', next.skill);
		const query = params.toString();
		window.history.replaceState(
			window.history.state,
			'',
			`${window.location.pathname}${query ? `?${query}` : ''}`,
		);
		setType(next.type);
		setSkill(next.skill);
	}

	const clear = () => update({ type: ALL, skill: ALL });
	const count = labels.resultCount
		.replace('{count}', String(filtered.length))
		.replace('{total}', String(projects.length));

	return (
		<div className="flex flex-col gap-8">
			<div className="flex flex-col gap-4">
				<ToggleGroup
					type="single"
					variant="outline"
					value={type}
					aria-label={labels.typeLabel}
					onValueChange={(value) => update({ type: value || ALL, skill })}
					className="flex-wrap"
				>
					<ToggleGroupItem value={ALL}>{labels.all}</ToggleGroupItem>
					{types.map((value) => (
						<ToggleGroupItem key={value} value={value}>
							{labels.types[value] ?? value}
						</ToggleGroupItem>
					))}
				</ToggleGroup>
				{skills.length > 0 && (
					<ToggleGroup
						type="single"
						variant="outline"
						size="sm"
						value={skill}
						aria-label={labels.skillLabel}
						onValueChange={(value) => update({ type, skill: value || ALL })}
						className="flex-wrap"
					>
						<ToggleGroupItem value={ALL}>{labels.all}</ToggleGroupItem>
						{skills.map(([slug, name]) => (
							<ToggleGroupItem key={slug} value={slug}>
								{name}
							</ToggleGroupItem>
						))}
					</ToggleGroup>
				)}
				<p className="text-sm text-muted-foreground" aria-live="polite">
					{count}
				</p>
			</div>

			{filtered.length === 0 ? (
				<div className="flex flex-col items-start gap-4 rounded-panel border border-border bg-card p-8">
					<p className="text-muted-foreground">{labels.empty}</p>
					<Button variant="outline" onClick={clear}>
						{labels.clear}
					</Button>
				</div>
			) : (
				<ul className="grid gap-6 md:grid-cols-2">
					{filtered.map((project, index) => {
						const meta = [project.typeLabel, project.role, project.year]
							.filter(Boolean)
							.join(' · ');
						return (
							<li key={project.id}>
								<article className="flex h-full flex-col gap-5 rounded-panel border border-border bg-card p-6 md:p-8">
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
								</article>
							</li>
						);
					})}
				</ul>
			)}
		</div>
	);
}
