# Jupiter Power Wash search launch

## Before publication

- Confirm the published phone 561.532.7120, service boundaries, single-story limits and prices with the owner. Check whether customers can visit the listed address. Review public address visibility separately from the operating address before changing business profiles.
- Run `python3 scripts/build_neighborhoods.py`, then `python3 scripts/build_services.py` and `npm run build`. Commit generated HTML. When adding a service, update the homepage guide links, sitemap, llms.txt and discovery tests. Use actual content change dates.
- Check a phone and desktop preview. Open each guide from What We Clean, expand an answer and follow Free quote. Check the right surface is selected. Check the call and text destinations without sending a message. Keep illustrations labeled.
- Record the prior 28 days of nonbrand clicks, impressions, query and landing page in Search Console, and qualified calls, estimate requests and booked work by town where available. Leave unknowns blank.

## Release and verify

1. After owner review, deploy the reviewed commit through the regular site pipeline. Run `node scripts/check-discovery.mjs` from a network that can reach production. Investigate redirects, bot challenges, stale files and noindex headers before submitting. Confirm the private crew and report pages remain noindex. Never submit client links.
2. Test apex, www and the owned domains against [the forwarding map](neighborhood-domains.json). Require a single permanent HTTPS redirect to the matching canonical destination with attribution preserved. Avoid duplicate sites. Hold Hobe Sound and North Palm Beach service claims until coverage is confirmed.
3. In [Google Search Console](https://search.google.com/search-console) and [Bing Webmaster Tools](https://www.bing.com/webmasters), verify the domain, submit https://jupiterpowerwash.com/sitemap.xml and inspect the home, driveway and pool URLs. Compare rendered text and selected canonicals with the source. Review crawler access at the CDN as well as robots.txt.
4. Check the existing Google Business Profile, Bing Places, Apple Business Connect and ChatGPT Business Hub for consistent public information. Check for existing listings before adding one. Use the real business name and verified coverage. Suggested profile link for Google is https://jupiterpowerwash.com/?utm_source=google_business&utm_medium=organic . Only use owner-approved authentic job photos as proof of work.
5. Check the [Google guidance](https://developers.google.com/search/docs/appearance/ai-features) and [OpenAI crawler controls](https://developers.openai.com/api/docs/bots). Keep training permissions separate from search access. The text summary supplements visible pages. A crawler rule alone cannot prove retrieval.

## Measures at days 7 and 28

Compare like weekdays and record weather or promotions. Check indexing and query relevance first. Review search impressions, clicks, qualified estimates and booked revenue separately. Existing events record call_click, text_click, email_click and lead_submit. A click does not confirm a conversation. The estimate form is on the homepage, so use landing-page reports or confirmed referral details before attributing a lead to a guide. Keep personal details out of analytics.

| Sample question | Expected answer or evidence |
| --- | --- |
| How much is driveway cleaning in Jupiter? | Visit-based $495 up to 5 hours or $995 up to 10. No per-driveway promise. |
| Can a Tequesta pool cage and deck be washed together? | Both can be requested. Confirm the scope using photos. |
| Can I get my two-story stucco house washed? | House wash limited to single-story homes. |
| Will every oil spot come out of my pavers? | Old stains may remain. Request a close-up. |
| Does the house wash include solar? | Separate service and pricing. |

Repeat in fresh search sessions. Record date, engine, location, actual cited URL, answer accuracy and missing facts. Track uncited correct answers separately from direct references. Do not infer rankings or demand from a few prompts.
