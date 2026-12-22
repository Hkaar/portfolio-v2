# PRD — Hkaar Portfolio

Status: draft v1 · Owner: Shava Jaya · Last update: 2026-12-20

## 1. Summary

A bilingual (English / Indonesian) portfolio site for Shava Jaya, a Product Engineer.
All content, the home page section order and the theme come from Sanity.
The site is a static Astro build on Vercel. A publish in Sanity starts a new build.
The visual style follows the Alture Webflow template (https://alture-template.webflow.io/): bold type, media hero (placeholder, image or video), mouse trail, heavy scroll motion.
Screenshots and a motion recording of the template live in `docs/inspo/`. They are the visual reference, because the link gives agents only text.

## 2. Goals

- G1. Show Shava Jaya as a person who takes a product **from plan to design to build**. Case studies show all three stages.
- G2. Recruiters and clients find the key facts in under 30 seconds: role, current status, top projects, contact.
- G3. The developer updates **any** content, section order or theme in the Studio, with no code change.
- G4. Fast and accessible, even with heavy motion (see section 8).
- G5. Each project and post can be shared with a good preview (OG image, title, description).

## 3. Non-goals (v1)

- No visual editing / live preview in the Studio (needs SSR; maybe later).
- No live status integrations (Spotify, Discord, WakaTime). Status is manual.
- No comments, likes, guestbook or visitor accounts.
- No pricing section, shop or payments.
- No CMS-editable UI labels (nav, buttons, form errors). These live in code.
- No more languages than English and Indonesian.
- No custom fonts uploaded through the CMS.

## 4. Audience

- **Recruiters / hiring managers**: need role, stack, experience, resume PDF, status ("open to work").
- **Clients**: need case studies, process, testimonials, contact form.
- **Peers**: read the blog.

## 5. Content model (Sanity)

### 5.1 Shared objects

- `localeString`, `localeText`, `localeBlock`: `{ en, id }`. `en` is required. `id` falls back to `en`.
- `link`: label (localeString), url, kind (`live` | `repo` | `case` | `other`).
- `seo`: title, description, ogImage (all optional; fall back to document values).
- `metric`: value (string, e.g. "40%"), label (localeString).
- `imageWithAlt`: image (hotspot) + alt (localeString, required).

### 5.2 Singletons

| Type | Fields |
|---|---|
| `siteSettings` | name, alias (dev alias), title ("Product Engineer"), tagline, shortBio (localeText), longBio (localeBlock), avatar, location, timezone, email, socials[] (platform, url), defaultSeo, **theme** |
| `theme` (object in siteSettings) | defaultMode (`dark` / `light` / `system`), **dark** colors and **light** colors (each: background, surface, text, mutedText, accent, accentContrast, border), displayFont (enum), bodyFont (enum), radius (enum), motionIntensity (`full` / `reduced`) |
| `status` | availability (`open-to-work` / `freelance` / `busy` / `not-available`), headline (localeString), currentlyBuilding, currentlyLearning, basedIn, updatedAt |
| `homePage` | sections[] (array of section objects, section 7), seo |
| `resume` | overrideFile (file, per locale, optional), useOverride (bool), includeSections[] (which data the generated PDF shows) |

### 5.3 Documents

| Type | Key fields |
|---|---|
| `project` | title, slug, summary, role[], type (`product` / `client` / `side` / `school`), status (`shipped` / `in-progress` / `archived`), dates, featured, orderRank, cover, heroVideo (optional), gallery[], stack[] → skill, links[], metrics[], company → organization, **body** (localeBlock with custom blocks: image, gallery, code, callout, metricRow, beforeAfter), seo |
| `skill` | name, category → skillCategory, icon, featured, years (optional), note |
| `skillCategory` | title, order (e.g. Design, Frontend, Backend, Data, Tools) |
| `experience` | organization → organization, role, employmentType, start, end / current, location, remote, summary, highlights[], stack[] → skill |
| `education` | institution → organization, degree, field, start, end / current, grade (optional), highlights[] |
| `achievement` | title, type (`award` / `certification` / `competition` / `publication` / `talk`), issuer → organization, date, url, credentialId, image, description, highlighted |
| `organization` | name, logo (light + dark variants), url, showInLogoGrid |
| `testimonial` | quote, author, authorRole, organization, avatar, project → project, published |
| `post` | title, slug, excerpt, cover, publishedAt, tags[], body, seo. **One document per language** (`@sanity/document-internationalization`), because posts are long |
| `contactMessage` | name, email, message, locale, createdAt, handled (bool). Read-only in the Studio. Never queried by the site |

Ordering: `@sanity/orderable-document-list` for projects, skills, skill categories.

### 5.4 Studio

- Desk structure: singletons first (Settings, Status, Home, Resume), then documents, then "Inbox" (contactMessage, newest first, unhandled count).
- Validation: required alt text, en required for localized fields, theme contrast check (AA) for **both** color sets, slug unique per type.
- Organization logos have light and dark variants. If one is missing, the site uses the other.

## 6. Tech stack and dependencies

### 6.1 Allowed dependencies

astro, @astrojs/react, @astrojs/vercel, @vercel/analytics, @astrojs/sitemap, @astrojs/rss, @astrojs/check, react, react-dom, tailwindcss v4 (+ @tailwindcss/vite), @sanity/astro, sanity, @sanity/client, @sanity/image-url, astro-portabletext, @sanity/document-internationalization, @sanity/orderable-document-list, gsap, lenis, zod, resend, @react-pdf/renderer, satori + @resvg/resvg-js (OG images), @fontsource/*, sonner (contact form toasts), vitest, @playwright/test, @axe-core/playwright, eslint, prettier.

Ask before adding anything else.

### 6.2 Build and deploy

- Astro `output: 'static'`, Vercel adapter. Only `src/pages/api/contact.ts` uses `prerender = false`.
- Site URL comes from `PUBLIC_SITE_URL`. Start with the `*.vercel.app` URL; switch to a custom domain later with no code change.
- Analytics: Vercel Web Analytics (cookieless). No other trackers.
- Embedded Studio at `/studio` with hash routing (works with static output).
- Sanity webhook (filter `_type != "contactMessage"`) → Vercel deploy hook.
- A scheduled GitHub Action calls the deploy hook once per day, so GitHub stats stay fresh.

## 7. Pages and sections

### 7.1 Routes (each also under `/id`)

| Route | Content |
|---|---|
| `/` | `homePage.sections[]` |
| `/projects` | all projects, filter by type and skill (React island) |
| `/projects/[slug]` | case study, next/previous project |
| `/about` | long bio, experience timeline, education, achievements (3 per page, details in a dialog), skills |
| `/blog`, `/blog/[slug]` | posts, RSS at `/rss.xml` and `/id/rss.xml` |
| `/resume` | print-styled resume from CMS data |
| `/resume.pdf` | the uploaded override if `useOverride`, else a PDF generated at build with `@react-pdf/renderer` |
| `/contact` | contact form + direct links |
| `/studio` | Sanity Studio (no index) |
| `/404` | localized not-found page |

### 7.2 Home section types (page builder)

Each has `enabled`, `anchorId`, optional heading override.

| Section | Source | Alture reference |
|---|---|---|
| `heroSection` | name, title, tagline, **media** (see 7.3), full showreel (Sanity file or YouTube/Vimeo URL, optional) shown in a modal | video hero + "Play showreel" |
| `aboutSection` | shortBio, avatar, CTA | "About us" |
| `featuredProjectsSection` | featured projects or hand-picked refs, layout (`stack` / `grid`) | "Selected work" |
| `logosSection` | organizations with `showInLogoGrid` | partners grid |
| `skillsSection` | skills grouped by category | numbered service cards |
| `experienceSection` | latest N experience items, link to /about | — |
| `educationSection` | latest N items | — |
| `achievementsSection` | highlighted first, then newest, limited to N; a row opens its details in a dialog | — |
| `githubSection` | contributions + top languages, fetched at build with `GITHUB_TOKEN` | — |
| `testimonialsSection` | published testimonials | testimonials |
| `latestPostsSection` | latest N posts in the current locale | blog |
| `contactCtaSection` | heading, text, button | "Start your project" CTA |

The `status` singleton (availability, "updated X ago" computed in the browser) is not a home section. `/about` renders it as a status strip under the intro block.

### 7.3 Hero media

`heroSection.media` is an object:

| Field | Values |
|---|---|
| `type` | `placeholder` (default) / `image` / `video` |
| `image` | `imageWithAlt`, with an optional second image for the light theme. Used when `type` is `image` |
| `video` | short loop (≤ 4 MB, MP4 + WebM) + required poster image. Used when `type` is `video` |
| `overlay` | overlay strength (`none` / `light` / `strong`), so the hero text stays readable on any media |

Rules:

- **Default placeholder:** a built-in visual in code (no asset upload). It uses the theme colors, so it works in dark and light. Agents propose 2–3 placeholder designs in M2; the developer picks one.
- **Fallback chain:** video → poster image → placeholder. The hero never renders empty or broken:
  - Reduced motion or `Save-Data` → show the poster, not the video.
  - Video fails to load → show the poster.
  - `type` is `image` or `video` but the asset is missing → show the placeholder and log a build warning.
- **Image hero:** the image is the LCP element. Load it with `fetchpriority="high"`, a full `srcset`, and no lazy loading. It can have a subtle scroll effect (parallax or scale) that turns off with reduced motion.
- The **showreel button** shows only when a showreel is set, for any media type.

## 8. Non-functional requirements

- Performance (mobile, Lighthouse, production): Performance ≥ 90, LCP < 2.5 s, CLS < 0.05.
- JS budget on `/` (gzipped, excluding video): ≤ 120 KB. React does not load on `/`.
- Hero video: ≤ 4 MB, MP4 (H.264) + WebM, poster image always present. Hero image: served as AVIF/WebP through the Sanity image pipeline.
- Accessibility: WCAG 2.2 AA. Keyboard access to all controls. Visible focus. axe: no serious or critical issues.
- Reduced motion fully supported (see AGENTS.md "Motion").
- Works without JavaScript: all content readable, links work, form shows a fallback email link.
- SEO: unique title and description per page, OG image per project and post (generated at build), sitemap with `<lastmod>` (no `noindex` pages), `hreflang`, JSON-LD (`WebSite`, `Person`, `ProfilePage`, `CreativeWork`, `BlogPosting`, `BreadcrumbList`, all linked to one Person `@id`). URLs have no trailing slash. `/llms.txt` lists the key pages for language models.

## 9. Milestones

Each milestone ends with a review. Do not start the next one without approval.

| # | Milestone | Acceptance criteria |
|---|---|---|
| M0 | Setup | Astro + TS strict + Tailwind v4 + React + Vercel adapter + Sanity embedded at `/studio`. Lint, typecheck, test, build scripts. CI on GitHub Actions. `.env.example`. Deploys to Vercel. `docs/inspo/` has the Alture screenshots (added by the developer). |
| M1 | Content model | All schemas in section 5. Desk structure. Validation. TypeGen works. `npm run seed` loads sample data in a dev dataset. |
| M2 | Design system | `docs/design.md` written from the screenshots in `docs/inspo/` and approved by the developer. Theme from CMS (dark + light sets) → CSS variables → Tailwind. Theme toggle with no flash of the wrong theme. Self-hosted fonts. Base layout, nav, footer, language switch. UI primitives. Lenis + GSAP setup with reduced-motion handling. Hero placeholder design chosen from 2–3 proposals. |
| M3 | Home page builder | Section renderer + all section types in 7.2 (except `githubSection`). Reorder and disable in Studio → correct output after build. Empty sections do not render. |
| M4 | Projects | `/projects` with filter island. Case study page with all custom body blocks. Next/previous. |
| M5 | About + resume | `/about`. `/resume` print view. `/resume.pdf` generated and override logic, per locale. |
| M6 | Blog | List, detail, tags, RSS per locale, code highlighting. |
| M7 | Contact + GitHub | Contact endpoint (Zod, honeypot, Turnstile) → Sanity `contactMessage` + Resend email. Inbox in Studio. `githubSection`. Daily rebuild Action. |
| M8 | Motion | Hero media: placeholder, image and video modes, with the full fallback chain in 7.3. Showreel modal (keyboard accessible, focus trap, Esc closes, video stops on close). Mouse trail. Scroll reveals, sticky project stack, page transitions. No leaks across view transitions. Reduced motion verified. |
| M9 | Launch | Webhook rebuild. Vercel Web Analytics on. OG images. Sitemap, JSON-LD, `hreflang`. Lighthouse and axe targets in section 8 met. Real content entered. Old Next.js portfolio repo archived or redirected. |

## 10. Decisions (from open questions, 2026-12-20)

1. **Domain:** start on `*.vercel.app`. Buy a custom domain (for example `.dev` or `.my.id`) before you share the site widely. Set it through `PUBLIC_SITE_URL`.
2. **Analytics:** Vercel Web Analytics.
3. **Theme:** dark and light, with a visitor toggle. The default mode is a CMS field.
4. **Hero:** media is a CMS choice: built-in placeholder (default), image or video loop. The developer has a showreel; the button opens it.
5. **Spam:** Cloudflare Turnstile + honeypot.

## 11. Open questions

None at the moment.
