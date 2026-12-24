# Portfolio review, 2026-12-24

Live home page compared with two other developer portfolios. Source: screenshots, home page text and a few project pages. Nothing here is done yet.

## Keep

- Case studies with the problem, the role and results.
- Proof: competition wins, GPA, GitHub activity, articles.
- Accessibility settings, dark mode, English and Indonesian.

## To do: content (Sanity)

- [ ] Rewrite the hero line. It says "Software Engineer" twice. Proposal: title "Product Engineer", line "I design and build web products, from first sketch to launch."
- [ ] Show "1st place, Hacknation 2026" in the hero. It now sits far down the page.
- [ ] Put Kita Studio first in the projects. It covers product, design and development.
- [ ] Add Takara (the Hacknation winner) as a project.
- [ ] Add a photo of Shava near the bio. Check first if the section has an image field.

## To do: domain (Vercel)

`hkaar.vercel.app` and `shava-jaya.vercel.app` both load, with no redirect. On the `hkaar` home page, the canonical, `hreflang`, `og:url` and `og:image` tags point to `shava-jaya`.

- [ ] Choose one main address. Proposal: `shava-jaya.vercel.app`, because the tags already use it.
- [ ] Redirect the other address to it in the Vercel domain settings.
- [ ] Check that `PUBLIC_SITE_URL` in Vercel matches. Redeploy if it changes.
- [ ] Use the same address on the resume, GitHub and LinkedIn.
