# 0004: Aurora is the default hero placeholder

Status: accepted

## Context

The hero needs a visual before real media is uploaded. Three CSS-only placeholders were proposed in M2: aurora, grid, and mesh. Each uses only theme variables, so it follows the light and dark palettes.

## Decision

`HERO_PLACEHOLDER` defaults to `'aurora'`. Switching is a one-line change to the constant in `src/lib/heroPlaceholder.ts`. All three stay in the codebase so the choice can be revisited after review.

## Consequences

- Aurora is the first thing visitors see until the hero media lands in M3 or later.
- Its drift animation is disabled under `prefers-reduced-motion`.
- Screenshots of the three variants in light and dark are not part of this change; they are taken in the browser check.
