import { getServerEnv } from './env.ts';

const GRAPHQL_URL = 'https://api.github.com/graphql';

const QUERY = `
query ($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { contributionCount date } }
      }
    }
    repositories(first: 50, isFork: false, ownerAffiliations: OWNER) {
      nodes {
        languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
          edges { size node { name color } }
        }
      }
    }
  }
}`;

export type ContributionDay = { date: string; count: number; level: number };
export type ContributionWeek = ContributionDay[];
export type LanguageShare = { name: string; color: string | null; percent: number };

export type GithubStats = {
	total: number;
	weeks: ContributionWeek[];
	languages: LanguageShare[];
};

type GraphqlResponse = {
	data?: {
		user?: {
			contributionsCollection: {
				contributionCalendar: {
					totalContributions: number;
					weeks: { contributionDays: { contributionCount: number; date: string }[] }[];
				};
			};
			repositories: {
				nodes: {
					languages: {
						edges: { size: number; node: { name: string; color: string | null } }[];
					};
				}[];
			};
		} | null;
	};
	errors?: { message: string }[];
};

/** Maps a day's commit count to a 0–4 intensity level. Thresholds match the rendered legend. */
export function bucketContributions(count: number): number {
	if (count <= 0) return 0;
	if (count <= 3) return 1;
	if (count <= 6) return 2;
	if (count <= 9) return 3;
	return 4;
}

/**
 * Top languages by bytes across public, non-fork repos. Percentages are floored to one decimal,
 * so the shares add up to at most 100.
 */
export function topLanguages(
	edges: { size: number; node: { name: string; color: string | null } }[][],
	limit = 5,
): LanguageShare[] {
	const sizes = new Map<string, { size: number; color: string | null }>();
	for (const repo of edges) {
		for (const { size, node } of repo) {
			const current = sizes.get(node.name);
			sizes.set(node.name, {
				size: (current?.size ?? 0) + size,
				color: current?.color ?? node.color,
			});
		}
	}
	const total = [...sizes.values()].reduce((sum, entry) => sum + entry.size, 0);
	if (total === 0) return [];
	return [...sizes.entries()]
		.sort((a, b) => b[1].size - a[1].size)
		.slice(0, limit)
		.map(([name, { size, color }]) => ({
			name,
			color,
			percent: Math.floor((size / total) * 1000) / 10,
		}));
}

/**
 * Fetches public contribution and language stats. Returns null when there is no token or the
 * request fails, so the GitHub section is skipped and the build still succeeds.
 */
export async function fetchGithubStats(username: string): Promise<GithubStats | null> {
	const token = getServerEnv().GITHUB_TOKEN;
	if (!token) {
		console.warn('[github] GITHUB_TOKEN is not set — GitHub section skipped');
		return null;
	}
	try {
		const res = await fetch(GRAPHQL_URL, {
			method: 'POST',
			headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json' },
			body: JSON.stringify({ query: QUERY, variables: { login: username } }),
		});
		if (!res.ok) {
			console.warn(`[github] request failed with status ${res.status} — GitHub section skipped`);
			return null;
		}
		const body = (await res.json()) as GraphqlResponse;
		const user = body.data?.user;
		if (!user) {
			console.warn('[github] user not found or response malformed — GitHub section skipped');
			return null;
		}
		const calendar = user.contributionsCollection.contributionCalendar;
		const weeks = calendar.weeks.map((week) =>
			week.contributionDays.map((day) => ({
				date: day.date,
				count: day.contributionCount,
				level: bucketContributions(day.contributionCount),
			})),
		);
		return {
			total: calendar.totalContributions,
			weeks,
			languages: topLanguages(user.repositories.nodes.map((repo) => repo.languages.edges)),
		};
	} catch (error) {
		console.warn(
			`[github] ${error instanceof Error ? error.name : 'error'} — GitHub section skipped`,
		);
		return null;
	}
}
