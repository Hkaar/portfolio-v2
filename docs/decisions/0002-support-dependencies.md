# 0002 Support dependencies

Added beyond PRD 6.1:

- `styled-components`, `react-is`: peer deps of `sanity`.
- `sanity-plugin-internationalized-array`: peer of `@sanity/document-internationalization`.
- `@types/*`, eslint/prettier plugins, `globals`, `@astrojs/check`: tooling.
- shadcn/ui (requested by developer): `class-variance-authority`, `clsx`, `tailwind-merge`, `radix-ui`, `lucide-react`.

## shadcn/ui policy

shadcn is React. It is used for **React islands** (contact form, project filter, dialogs) in `src/components/ui/*.tsx`, generated with `npx shadcn add`. shadcn token names (`--color-primary`, `--color-border`, ...) are mapped to CMS theme variables in `src/styles/global.css`. Static Astro primitives use the same token names and the same class recipes, in `src/components/ui/*.astro`, so both look identical. No hex values.

## Build read token role

The build token needs role `viewer` (not `viewer-published`): `translation.metadata` documents are invisible to `viewer-published`, which breaks blog language switching. The client sets `perspective: 'published'`, so drafts are never rendered.
