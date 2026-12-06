# SEO Roast Roadmap: jupiterpowerwash.com (2026-12-06)

Verdict: the site is easy for every crawler and AI engine to read. The money leaks are off the site: a brand-new phone number that the rest of the internet doesn't know yet, and a one-page site trying to rank for six services in four towns.

(This file is served as a 404 on the live site; see `_routes.json`.)

| # | Tier | Issue | Revenue impact | Fix | Owner | Status |
|---|---|---|---|---|---|---|
| 1 | FATAL | Every unknown URL returned 200 with the homepage (no `404.html`, so Pages fell back to the homepage) | Typo and old URLs indexed as duplicate homepages, which dilutes the one page that ranks | Branded `404.html` (noindex) returns a real 404 | agent | shipped in PR |
| 2 | REVENUE | The whole repo was public: `/worker/index.js`, `/worker/wrangler.toml`, `/tests/`, `/scripts/` | Leaks the Cloudflare account and database ids and internal email addresses, and makes indexable junk URLs | `functions/_middleware.js` plus `_routes.json` 404 those paths only | agent | shipped in PR |
| 3 | REVENUE | Phone changed to **561.532.7120** on 2026-12-06. Google Business Profile and directories still carry 561-600-9274 | A name/address/phone (NAP) mismatch between Google Business Profile and the site costs local map rankings, and calls go to the old number | Update the Google Business Profile first, then Apple Business Connect, Bing Places, Facebook, Yelp, Nextdoor, BBB, Angi/Thumbtack. Use the exact name "Jupiter Power Wash", the same address, and 561.532.7120 | owner | next |
| 4 | REVENUE | `sameAs` is empty in the LocalBusiness structured data | Google and AI engines can't tie the site to the Google Business Profile or social pages, so they're less confident the business is real | Send the Google Business Profile, Facebook and Instagram URLs; the agent adds them to `sameAs` (5 minutes) | owner → agent | waiting on URLs |
| 5 | REVENUE | `www.jupiterpowerwash.com` serves 200 instead of redirecting to the apex domain. Canonical tags cover it for now | Split signals and duplicate host in some engines | Cloudflare dashboard → Rules → Redirect Rules → template "Redirect from WWW to root", 301, keep query string | owner (dashboard) | next |
| 6 | REVENUE | Title said only "power washing"; most local searches say "pressure washing" | Missing the higher-volume search phrase in the strongest on-page signal | Title and description now say "Pressure & Power Washing in Jupiter, FL"; new FAQ answers "pressure vs power washing" (page, structured data, `llms.txt`) | agent | shipped in PR |
| 7 | REVENUE | `jupwash.pages.dev` and preview builds were indexable copies of the site | Duplicate-content risk | `_headers`: `X-Robots-Tag: noindex` on `*.pages.dev` | agent | shipped in PR |
| 8 | COMPOUNDING | One page tries to rank for 6 services × 4 towns | "solar panel cleaning jupiter fl" and "driveway cleaning tequesta" hit a section, not a page | Build `/solar-panel-cleaning` first (unique content already exists), then `/driveway-cleaning` and `/pool-deck-cleaning`. Add town pages (Tequesta, Palm Beach Gardens, Juno Beach) only with real local content such as jobs, streets or HOAs, never templated city swaps | agent | next sprint |
| 9 | COMPOUNDING | Reviews live only on the site (3 testimonials), not on Google | Review count and recency drive map-pack position more than anything on the site | Text a Google review link after every job; reply to each review. Never mark up the site's own testimonials as Review structured data | owner | ongoing |
| 10 | COMPOUNDING | Search Console and Bing Webmaster Tools status unknown | Can't see indexing or queries. Bing's index feeds ChatGPT search and Copilot | Verify both, submit `/sitemap.xml`, request indexing of `/` | owner | next |
| 11 | COMPOUNDING | No local link profile measured (no Ahrefs or DataForSEO access in this run) | Authority gap vs. competitors unknown | Free local links first: Jupiter-Tequesta-Juno Beach Chamber, BBB, HOA newsletters, local sponsorships | owner | later |
| 12 | COMPOUNDING | AI answer visibility not tracked | Can't tell whether ChatGPT or Perplexity name Jupiter Power Wash for "pressure washing Jupiter FL" | Check monthly in ChatGPT, Perplexity and Google AI Overviews: "best pressure washing in Jupiter FL", "how much is pressure washing in Jupiter" | agent | monthly |

## Already passing
- `robots.txt` allows all crawlers, including GPTBot, OAI-SearchBot, ClaudeBot and PerplexityBot. All got 200 plus full HTML in testing.
- Prices ($495, $995, $1,795) are plain HTML text, the same in structured data, `llms.txt` and the Splash chatbot.
- LocalBusiness structured data has address, coordinates, hours, the 4 towns served, offers and a 12-question FAQ that matches the visible FAQ.
- Canonical tags on every page; http → https is a 301; sitemap is valid.
- The main call to action ("Text us a photo") and both prices are visible on first load at desktop and phone sizes.

## Fluff (ignore until the rows above ship)
- Cloudflare Email Obfuscation turns the visible email address into JavaScript. Structured data and `llms.txt` still carry it in plain text.
- "200+ Happy Customers" and "100% Satisfaction" can't be verified. Back them with Google review counts once #9 is running.
- A second Pages project (`jupwash-1`) builds the same repo. It's harmless now that `*.pages.dev` is noindexed, but consider deleting it.
