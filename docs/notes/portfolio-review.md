# Portfolio review, 2026-12-24

Live home page compared with two other developer portfolios. Source: screenshots, home page text and a few project pages. Content items published on 2026-12-24.

## Keep

- Case studies with the problem, the role and results.
- Proof: competition wins, GPA, GitHub activity, articles.
- Accessibility settings, dark mode, English and Indonesian.

## To do: content (Sanity)

- [x] Rewrite the hero line. The title stays "Software Engineer".
- [x] Show the Hacknation 2026 win in the hero.
- [x] Put Kita Studio first in the projects.
- [x] Show Takara (the Hacknation winner) on the home page. The case study already existed.
- [x] Explain the dragon in the long bio on the About page.
- [ ] Replace the avatar with a photo of Shava. It is a kitten now, but its alt text says "Portrait of Shava Jaya". The home page About section has no image field.

## To do: domain (Vercel)

`hkaar.vercel.app` and `shava-jaya.vercel.app` both load, with no redirect. On the `hkaar` home page, the canonical, `hreflang`, `og:url` and `og:image` tags point to `shava-jaya`.

- [ ] Choose one main address. Proposal: `shava-jaya.vercel.app`, because the tags already use it.
- [ ] Redirect the other address to it in the Vercel domain settings.
- [ ] Check that `PUBLIC_SITE_URL` in Vercel matches. Redeploy if it changes.
- [ ] Use the same address on the resume, GitHub and LinkedIn.
