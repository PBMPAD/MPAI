# mpai.site

The MPAI website: plain HTML, CSS and JavaScript, published by GitHub Pages from `main` (see README.md).
Matthew is not a developer: explain each step in plain English and keep changes small enough to check.

Read BRIEF.md before changing anything on the site. It is the full brief and the log of every decision;
the latest dated update wins when two disagree. CONCEPT-3-PLAN.md holds the finder plan.

## Rules that never change

- Never push to `main`. Work on a branch; Matthew merges by pull request. (A hook blocks it.)
- Never mention Matthew's day job or employer on any page. (A hook blocks the obvious words.)
- MPAI does not sell to surveyors or other professional services. Leave them out of business-type lists, examples and wants.
- No testimonials, client logos, statistics or time-saved figures until they are real.
- British English, plain words for busy owners who are not technical, sentence case, no emojis. Dates as dd/mm/yy.
- Any change to how the site looks: show Matthew the before and after, AI side next to Websites side, on desktop and phone, before calling it done. Use /before-after.

## Where things live

- Prices and wants: `data/offers.json` and `data/wants.json` only. `tools/apply-offers.js` copies them into the pages (a hook runs it after either file changes). `llms.txt` is still edited by hand.
- Hidden Google data (JSON-LD) copies visible prices and FAQs word for word. Change both together.
- Titles 60 characters or fewer, descriptions 160 or fewer; og and twitter tags match them.
- New pages go in `sitemap.xml` and `llms.txt`. New notes files (.md) go in the `exclude` list in `_config.yml`, or they are published.
- Websites blog posts are scheduled with /schedule-post and go live from `_scheduled/` on their date.
- Before a pull request, ask the site-checker agent to review the change.

## Design

The impeccable skill is in `.claude/skills/impeccable`. If a DESIGN.md is added, it describes MPAI's own look.
Designs borrowed for ideas (for example from awesome-design-md) go in `design-refs/`, never in DESIGN.md:
take one idea at a time and fit it to MPAI's colours and type.
