# AGENTS.md — Hkaar Portfolio

Instructions for AI coding agents (Claude Code, Codex, Cursor and others) that work in this repository. Humans can read it too.

## What this project is

A personal portfolio site for **Shava Jaya** (dev alias: Hkaar), a **Product Engineer**: one person who plans, designs (UI/UX) and builds products.
The site shows projects (as full case studies), skills, experience, education, achievements, current status, bio, a blog and testimonials.

The site is **data-driven**:

- **Content** comes from Sanity. No content is hard-coded.
- **Page structure** comes from Sanity. The home page is an ordered list of sections. The editor can turn sections on and off and change their order.
- **Theme** comes from Sanity. Accent colors, font choice and hero media are CMS fields.

Stack:

- **Astro** (latest stable, TypeScript strict), static output, with on-demand rendering **only** for the contact endpoint.
- **Sanity** (embedded Studio at `/studio` through `@sanity/astro`), GROQ, Sanity TypeGen.
- **Tailwind CSS v4**. Theme tokens are CSS variables. Tailwind reads them through `@theme`.
- **React** for interactive islands only.
- **GSAP + ScrollTrigger** and **Lenis** for motion. Astro view transitions for page transitions.
- **Vercel** hosting. Sanity publish → webhook → Vercel deploy hook → new static build.
- Languages: **English** (default, no prefix) and **Indonesian** (`/id/...`).

Visual reference: the Alture Webflow template (https://alture-template.webflow.io/). Keep its layout rhythm, bold type, media hero with showreel button, custom mouse trail, logo grid and stats. Do not copy its text, images or brand.

The link gives only page text. **For the look, use the screenshots in `docs/inspo/`** (full-page desktop and mobile, section close-ups, and an optional screen recording of the motion). Read them before any UI or motion work. If a section has no screenshot, ask the developer. Do not guess the style.

## Read these first

| File | What it has |
|---|---|
| `docs/PRD.md` | Scope, content model, routes, milestones and acceptance criteria. **The source of truth.** |
| `docs/design.md` | Design tokens, type scale, spacing, motion rules (written in milestone M2) |
| `docs/inspo/` | Alture screenshots and motion recording. The visual reference for layout, rhythm and motion |
| `docs/decisions/` | ADRs. Do not reopen a decision without a new ADR. |
| `docs/notes/` | Per-milestone notes |
| `sanity/schemas/` | The content model in code. Must match PRD section 5. |

## How to work

1. **One milestone at a time** (PRD section 9). Finish all acceptance criteria, then stop and write a short summary for review. Do not start the next milestone without approval.
2. **Plan before large changes.** For a change in more than 3 files, write a short plan first.
3. **Schema first.** If a feature needs new data, change the Sanity schema, run TypeGen, then write the UI.
4. **Small commits.** One feature or fix per commit. Message format: `area: what changed` (for example `sections: hide stats section when it has no items`).
5. **Do not implement non-goals** (PRD section 3), even if they look easy.
6. **Ask before you add a dependency** that is not in PRD section 6.

## The developer

- Knows **Astro** and **Sanity** well. Do not explain their basics.
- Knows **GSAP, ScrollTrigger and Lenis** only at a basic level. Add short comments that explain motion concepts where they appear (timelines, scrub, pin, `matchMedia`, cleanup with `gsap.context()` / `revert()`).
- Is also a designer. When a design choice is not in `docs/design.md`, ask. Do not invent a new visual style.
- When you explain something to the developer, use **ASD-STE100 Simplified Technical English**: short sentences, one instruction per sentence, active voice, simple words.

## Development environment

- Developer machine: **Fedora Linux**.
- Required tools: Node LTS, npm, a Sanity account and project, the Vercel CLI (optional).
- Environment variables: see `.env.example`. Never commit `.env`.

## Commands

These are created in milestone M0. Keep this list correct when scripts change.

```bash
npm install                 # install deps
npm run dev                 # Astro dev server; Studio at http://localhost:4321/studio
npm run build               # static build (+ contact endpoint as a Vercel function)
npm run preview             # preview the build
npm run lint                # ESLint + Prettier check
npm run typecheck           # astro check && tsc --noEmit
npm test                    # Vitest (query mappers, i18n helpers, theme utils, form validation)
npm run test:e2e            # Playwright smoke tests + axe checks (local: one page per route template; CI: every page)
npm run check:budget        # home page gzipped JS <= 120 KB, no Astro islands (run after build)
npm run typegen             # sanity schema extract && sanity typegen generate
npm run seed                # load sample content into a dev dataset (never production)
```

**Before you say that a task is done:** run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. All must pass. For UI work, also run `npm run test:e2e`.

## Repository layout

```
sanity.config.ts            Studio config (embedded at /studio)
sanity.cli.ts               CLI config (typegen, deploy)
sanity/
  schemas/documents/        project, post, experience, education, achievement, skill, ...
  schemas/singletons/       siteSettings, status, homePage, resume
  schemas/sections/         page-builder section objects (heroSection, projectsSection, ...)
  schemas/objects/          shared objects (localeString, link, seo, metric, ...)
  structure.ts              Studio desk structure (singletons pinned at the top)
src/
  pages/                    thin route files only (en)
  pages/id/                 thin route files only (id)
  pages/api/contact.ts      the ONLY on-demand route (prerender = false)
  pages/resume.pdf.ts       build-time PDF endpoint
  views/                    page logic shared by en and id routes
  components/sections/      one .astro component per section type
  components/ui/            buttons, tags, cards, headings
  components/islands/       React components (contact form, project filter)
  motion/                   GSAP / Lenis modules, one file per effect
  lib/sanity/queries.ts     ALL GROQ queries (defineQuery)
  lib/sanity/              loaders, image helper, portable text components
  lib/i18n/                 locale helpers, UI strings (en.json, id.json)
  lib/theme.ts              CMS theme → CSS variables
  styles/global.css         Tailwind v4 entry, @theme tokens
  sanity.types.ts           generated by TypeGen. Do not edit by hand.
scripts/seed.ts             sample content
docs/                       PRD, design, decisions, notes
docs/inspo/                 Alture screenshots + motion recording (reference only, never shipped)
```

## Code rules

### Data and Sanity

- All GROQ queries live in `src/lib/sanity/queries.ts` and use `defineQuery`, so TypeGen can type them. No inline queries in components.
- Run `npm run typegen` after each schema change. Commit `sanity.types.ts`.
- Pages read Sanity **at build time** only. There are no runtime Sanity calls.
- Every section must handle missing or empty data. **A section with no items does not render.** A missing optional field never breaks the build.
- A missing required document (for example `siteSettings`) **fails the build** with a clear error message.
- Localized fields use the shared `localeString` / `localeText` / `localeBlock` objects (PRD section 5.1). Read them through `t(field, locale)` in `src/lib/i18n/`, which falls back to English.
- Images: use the image helper (`@sanity/image-url`) with explicit widths, `srcset` and the hotspot. Every image field has a required `alt` (Studio validation).
- Never store contact messages in Sanity. The dataset is public. The contact endpoint only sends an email through Resend.

### Page builder

- The home page renders `homePage.sections[]` in order through `components/sections/SectionRenderer.astro`.
- Each section object has `enabled`, `anchorId` and an optional heading override.
- To add a section type: add the schema object in `sanity/schemas/sections/`, add it to the `sections` array, add the query projection, add the component, add it to the renderer map. Update PRD section 7.
- An unknown section type logs a build warning and renders nothing.

### Theme and styling

- **All colors** come from CSS variables. No hex values in components or Tailwind classes.
- `BaseLayout.astro` writes the CMS theme into a `<style>` block on `:root` through `src/lib/theme.ts`. `global.css` maps those variables into Tailwind with `@theme`.
- Fonts are **self-hosted** (`@fontsource`). The CMS selects a font from a fixed list. It never sends a font URL.
- The Studio validates theme colors: text on background must pass WCAG AA contrast, in **both** the dark and light sets.
- **Dark / light toggle:**
  - `theme.ts` writes both color sets: `:root[data-theme="dark"]` and `:root[data-theme="light"]`.
  - A small inline script in `<head>` sets `data-theme` **before first paint**. Order: saved choice → CMS `defaultMode` → `prefers-color-scheme` (when `defaultMode` is `system`).
  - Save the choice in `localStorage` inside `try/catch`. If storage fails, the toggle still works for the current page.
  - Keep the theme across view transitions (`astro:after-swap`).
  - The toggle is a real `<button>` with an accessible name and `aria-pressed`.
  - Logos and images with dark/light variants show the variant for the current theme.
- Tailwind: utility classes in markup. Extract a component, not an `@apply` rule, when a pattern repeats.

### React islands

- Use React only when a component needs client state (contact form, project filter). Everything else is `.astro`.
- Prefer `client:visible` or `client:idle`. Use `client:load` only with a reason in a comment.
- React must not load on a page that has no island. The Studio bundle must load only on `/studio`.

### Motion

- All motion code lives in `src/motion/`. One module per effect (`lenis.ts`, `reveal.ts`, `projectStack.ts`, `mouseTrail.ts`, `heroMedia.ts`).
- **Content is visible without JavaScript.** Hide elements for an entrance animation only after JS adds a class (for example `html.js`).
- **Respect `prefers-reduced-motion`.** With reduced motion: no smooth scroll, no mouse trail, no scrub or parallax; reveals become simple fades or nothing. Only an explicit choice in the accessibility panel (`data-a11y-motion="full"`) overrides it. In CSS, use `@variant motion-on`; in JS, use `src/motion/reduced.ts`.
- Use `gsap.matchMedia()` for breakpoint and reduced-motion branches.
- With view transitions, start effects on `astro:page-load` and kill them on `astro:before-swap`. Use `gsap.context()` and call `revert()`. No leaked ScrollTriggers.
- The mouse trail runs only on devices with a fine pointer (`(pointer: fine)`), on a single `<canvas>`, with `requestAnimationFrame`. It stops when the tab is hidden.
- **Hero media** has three modes: `placeholder` (default), `image`, `video` (PRD section 7.3).
  - The placeholder is built in code and uses theme variables. It needs no upload and works in both themes.
  - Follow the fallback chain: video → poster → placeholder. The hero must never render empty.
  - The hero video is muted, `playsinline`, has a poster image, and does not autoplay with reduced motion or with `Save-Data`.
  - A hero image is the LCP element: `fetchpriority="high"`, no lazy loading, full `srcset`.

### i18n

- Astro i18n routing: `defaultLocale: 'en'`, `locales: ['en', 'id']`, `prefixDefaultLocale: false`.
- UI chrome text (nav labels, button text, form errors) lives in `src/lib/i18n/en.json` and `id.json`. No hard-coded UI strings.
- Content text comes from Sanity localized fields.
- Each page sets `<html lang>`, `hreflang` alternates and a language switch that keeps the current page.

### TypeScript

- Strict mode. No `any` without a comment.
- Validate all external input with Zod (contact form, environment variables).

## Tests

- Vitest: query result mappers, `t()` fallback, theme → CSS variable output, contrast check, contact form schema.
- Playwright: every route builds and renders in both locales; no console errors; axe finds no serious or critical issues.
- Add a test for each bug fix.
- **Keep e2e light.** It runs on a developer laptop.
  - Do not raise the local worker cap (4) or record traces on every test.
  - A local run checks one page per route template and locale. Only CI checks every built page. Do not write a test that loops over all pages or slugs locally.
  - Add a browser test only for behaviour that needs a browser. Put pure logic in Vitest.
  - Run axe with reduced motion, so it does not read text in the middle of a fade.

## Security and privacy

- Never commit secrets. Secrets live in Vercel environment variables and `.env` (git-ignored).
- Server-only secrets never use the `PUBLIC_` prefix: `SANITY_API_WRITE_TOKEN`, `RESEND_API_KEY`, `GITHUB_TOKEN`, `TURNSTILE_SECRET_KEY`.
- The Sanity write token has the smallest scope possible. It is used only by local scripts (`npm run seed`). Do not set it in Vercel.
- The contact endpoint: Zod validation, honeypot field, Turnstile check, length limits. Return generic errors. Never echo user input into HTML or email without escaping.
- Analytics: Vercel Web Analytics only (cookieless). No other trackers.
- The site URL comes from `PUBLIC_SITE_URL`. Never hard-code a domain.

## When you are not sure

Check the PRD first. If the PRD does not answer the question, ask the developer. Do not guess on: schema changes that delete or rename fields, new dependencies, new on-demand routes, anything that changes the visual style, or anything that sends data to a third party.
