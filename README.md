# Hkaar Portfolio

Portfolio site of Shava Jaya (Hkaar), a Product Engineer. It shows projects as case studies, skills, experience, education, a blog and testimonials, in English and Indonesian.

The site is data-driven. Content, page structure (home page sections and their order) and theme (colors, font, hero media) all come from Sanity.

## Stack

- Astro (static output; the contact endpoint is the only on-demand route), TypeScript strict
- Sanity (embedded Studio at `/studio`), GROQ, TypeGen
- Tailwind CSS v4, shadcn/ui, React islands where needed
- GSAP, ScrollTrigger, Lenis
- Vercel hosting. A Sanity publish triggers a Vercel deploy hook, which starts a new static build.

## Setup

Needs Node 22.23.4 or newer (CI uses 24) and a Sanity project.

1. `npm install`
2. Copy `.env.example` to `.env` and fill in the values.
3. `npm run dev`. The site runs at http://localhost:4321 and the Studio at http://localhost:4321/studio.

## Commands

| Command                | What it does                                                             |
| ---------------------- | ------------------------------------------------------------------------ |
| `npm run dev`          | Astro dev server                                                         |
| `npm run build`        | Static build, plus the contact endpoint as a Vercel function             |
| `npm run preview`      | Preview the build                                                        |
| `npm run lint`         | ESLint and Prettier check                                                |
| `npm run typecheck`    | `astro check` and `tsc --noEmit`                                         |
| `npm test`             | Vitest unit tests                                                        |
| `npm run test:e2e`     | Playwright smoke tests and axe accessibility checks                      |
| `npm run check:budget` | JS budget check (run after build)                                        |
| `npm run typegen`      | Extract the Sanity schema and generate `src/sanity.types.ts`             |
| `npm run seed`         | Load sample content into a dev dataset. Never run it against production. |

Run lint, typecheck, test and build before you merge. For UI work, run the e2e tests too. CI runs all of them on every push.

## Deploy

1. Fill the `production` dataset in Sanity first. The build fails if `siteSettings` or `homePage` is missing.
2. Create a read token and make the dataset private: `npx sanity dataset visibility set production private`.
3. Import the repository in Vercel. Set the variables from `.env.example` before the first build, with `PUBLIC_SANITY_DATASET=production` and real Turnstile keys.
4. Add the Vercel URL to the Sanity CORS origins.
5. Create a Vercel deploy hook. Save its URL as the GitHub secret `VERCEL_DEPLOY_HOOK_URL`. The `Daily rebuild` workflow uses it to refresh GitHub stats.
6. Add a Sanity webhook to the same hook. Filter: `_type != "contactMessage"`. Triggers: create, update, delete.
7. For CI, set the GitHub repository variables `PUBLIC_SANITY_PROJECT_ID` and `PUBLIC_SANITY_DATASET`, and the secret `SANITY_API_READ_TOKEN`. Use the same values as in Vercel. Without them the CI build fails.

Server-only secrets (`SANITY_API_WRITE_TOKEN`, `RESEND_API_KEY`, `GITHUB_TOKEN`, `TURNSTILE_SECRET_KEY`) never use the `PUBLIC_` prefix.

## Documentation

- `AGENTS.md`: rules for contributors and AI coding agents
- `docs/PRD.md`: scope, content model, routes, milestones
- `docs/design.md`: design tokens, type scale, motion rules
- `docs/decisions/`: architecture decision records
- `docs/notes/`: per-milestone notes

## License

Apache License 2.0. See `LICENSE`.

The license covers the source code in this repository. Site content and media (text, images, case studies) are stored in Sanity, are not part of this repository, and are not covered by the license. All rights reserved.
