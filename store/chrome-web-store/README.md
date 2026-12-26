# Chrome Web Store listing

These files are the versioned source for the production listing. Chrome Web
Store API v2 can upload and publish a package. It cannot update listing text,
screenshots, category, or privacy fields. Copy the values below into the
[Developer Dashboard](https://chrome.google.com/webstore/devconsole) after
`npm run check:docs` passes.

## Files

| File                       | Dashboard field                                     |
| -------------------------- | --------------------------------------------------- |
| `listing.json`             | Name, summary, category, language, URLs             |
| `description.md`           | Detailed description                                |
| `privacy-practices.md`     | Single purpose, permission justifications, data use |
| `images/icon-128.png`      | Store icon, 128x128                                 |
| `images/screenshots/`      | 1 to 5 screenshots, 1280x800 or 640x400             |
| `images/promo-small.png`   | Small promo tile, 440x280                           |
| `images/promo-marquee.png` | Marquee promo tile, 1400x560                        |

The short description must stay within 132 characters and match
`package.json` / the manifest description. The detailed description must stay
within 16,000 characters.

## Dashboard checklist

- [ ] Create the first listing in the Developer Dashboard. API v2 cannot create items.
- [ ] Paste `listing.json` name, short description, category, and language.
- [ ] Paste `description.md` into the detailed description.
- [ ] Set the homepage, support URL, and privacy policy URL from `listing.json`.
- [ ] Enable GitHub Pages so the privacy policy URL resolves to `/privacy/` on the docs site.
- [ ] Upload the store icon, screenshots, and promo tiles from `images/`.
- [ ] Fill Privacy practices from `privacy-practices.md`, including every manifest permission.
- [ ] Confirm the listing matches the built manifest permissions and match patterns.
- [ ] After a release tag, upload happens only when the v2 secrets exist; listing text still needs a dashboard update.

## Updating listing text through an API

API v2 has no listing-metadata endpoint. Do not scrape the dashboard from CI
and do not store dashboard cookies in GitHub secrets. If Google later adds a
supported listing API, document it in an ADR before wiring it into the release
workflow.
