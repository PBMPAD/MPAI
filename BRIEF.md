# MPAI website: design brief (for Claude Code)

Open this folder in Claude Code and say: "Read BRIEF.md and continue from Next changes."

## What MPAI is
Bespoke Claude set-ups for small businesses. Simple to use, no AI experience needed, gets work done. Founder: Matthew Price, a chartered surveyor who automated his own working day first. The site never names his employer.

## Showing a change of look (rule, 02/12/26)
Any significant change to how the site looks (colours, light or dark, layout, type, hero) must be shown to Matthew as a before and after, with the AI side and the Websites side next to each other, before it is called done. Run: node tools/compare-sides.js <before-commit> <out-folder>. It writes compare-desktop.png and compare-phone.png (rows: before and after; columns: AI side and Websites side). Send both.

## Who it's for
Any small business owner who isn't technical and is busy. Reading level: plain English, no jargon, no hype.

## The one action
Send the "five jobs" form (contact.html). The form emails Matthew only. No call booking.

## Brand
- Name: MPAI, as a brand (never spelt out).
- Colours (from the logo): navy #0F1B2D, teal #19A39A, mint #7FD8CF, paper #F4F7FA, ink #16202C. Dark mode swaps paper and navy.
- Type: Space Grotesk (headings, matches the logo), Atkinson Hyperlegible (body, chosen for readability).
- Voice: plain and friendly, first person ("I set up..."), short sentences, sentence case.
- The memorable element: the "five jobs" list on the home page, struck through one by one on load. Keep everything else quiet.

## Pages
Home, How it works, About, Contact, plus Thanks (after the form).

## Rules
- Prices on the site: set-up is from £1,000 for a sole trader and covers any five of seven jobs (the client picks five); up to two extra jobs of their own are quoted once Matthew has seen them, never included in the £1,000; Keep it running £100 a month (maintenance and support for the existing set-up only; 12 months for the price of 10); Keep it growing is bespoke, price on request, because each build varies in complexity and time. Founding terms stay on the About page. A monthly skill is one small job built in up to an hour; anything bigger is a quoted bespoke build.
- No testimonials, client logos, statistics or time-saving figures until they are real.
- Sending: simple, low-risk emails and chasers (invites, invoice chasers) go out automatically; higher-risk ones Claude drafts and the client approves first. Never promise that everything is checked first.
- Clients need their own paid Claude plan: say so plainly.
- Accessible: keyboard focus visible, labels on every field, works at phone width, respects reduced motion.

## Search engines
(02/12/26: the _headers file only works on Netlify. On GitHub Pages the thanks page relies on its own robots meta tag.)
The site is currently hidden from search engines (a noindex meta tag on every page and a `_headers` file). To launch publicly: remove the robots meta tag from each page and delete `_headers`, then redeploy.

## Hosting
Static files on GitHub Pages, served from the main branch, custom domain mpai.site (CNAME). The domain name is managed at Netlify. Forms post to Formspree (FORM_ACTION in solutions.js), with email notifications to Matthew set in the Formspree dashboard. Work on a branch and merge by pull request; never push straight to main. See README.md.

## Placeholders to fill
- [Your photo] on Home and About.
- One personal line on About.
- The email address in the footer once the domain is live.

## Next changes (phase 2)
1. Add the 60-second MPAI explainer video to Home, under the hero, once made (exported MP4, with a poster image and captions).
2. Lead teaser: when a form arrives, Claude matches the five jobs to MPAI's solution patterns and drafts a reply to the sender with a short personalised teaser video link. Matthew approves before it sends. See README for the approach.


## Positioning (03/11/26)
- Local: small businesses in Brentwood and surrounding areas. Service-area business, no address on the site.
- Message: more time for the work that matters. Seven jobs that are the pain points of most small businesses; the client picks any five, from £1,000 for a sole trader, extras quoted.

## Update (03/11/26, later)
- Slogan and Home headline: "More time for the work that matters" (no full stop). It replaces "Do the job, not the admin", which could worry administrators.
- The seven jobs: Your day, briefed; Claude knows your business; Paperwork ready to go; Invoices sent and chased; Meetings and calls turned into actions; Presentations built for each client; Staff expenses, calculated. The client picks any five; the second brain is always set up first.
- Presentations built for each client and Staff expenses, calculated are not built yet. Build and test them, or label them "coming soon", before launch.
- The contact form keeps the name "five-jobs" so Netlify notifications keep working; its checkbox names changed (want-day, want-second-brain, want-paperwork, want-invoices, want-meetings, want-presentations, want-expenses).
- The "Keep it growing" and care plan wording still shows two plans; the business plan has three (£100, £250, £500).
- Site is now indexable by Google (noindex removed), except the thanks page.

## Update (03/11/26, evening)
- Mobile: tabs sit in a burger menu (nav.js, no-JS fallback shows a plain list). Home was cut from about 9,100px to about 4,400px on a phone: the seven job descriptions are tap-to-open on phones, and the repeated "how it works", "what I set up underneath" and care plan blocks were removed from Home (they live on How it works). Page spacing tightened on phones.
- Video: "MPAI in 60 seconds" redrawn for the seven jobs, new headline and "from £1,000"; same music bed; drawn in Inter because Space Grotesk was not available when it was made. Poster refreshed. The video still says "A 30-minute call" to match the site.
- Home CTA heading is now "Ready to get your time back?".

## Update (08/11/26): hero video
- The hero panel behind the desk card now has a looping video: mint sky, drifting clouds, Essex hills with a church spire and cloud shadows. Brand colours only, no people or text. Inspired by the Bankyz, Voxai and Apogee heroes.
- Files: images/video/hero-sky.mp4 (20-second seamless loop, 960x540, about 260 KB) and images/video/hero-sky-poster.jpg (about 20 KB, shows straight away).
- Loads after the rest of the page, only on screens 700px and wider, never with reduced motion or data saver, and pauses when scrolled out of view.
- To change it, edit tools/render_hero.py and re-run it (instructions at the top of the file).

## Update (15/11/26): Home and The five jobs rebuilt
- Home is now "your trade first". A navy first screen asks "What do you run?", with the same business types as the contact page. One tap fills a list of five jobs that is already full, with name and email directly below. Sending a five-job list takes two taps, down from seven.
- Under the list: what happens after you send it (five steps), three boxes (what it costs, who presses send, what you need), Matthew's own results, then the close.
- The five jobs page (jobs.html) is now one Monday: a finished 07:30 morning brief on the sky video, then a timeline with each job shown as what it produces and who presses send. The tap-to-open list has gone.
- Files: home.css and home-ticket.js (Home), jobs.css and jobs-day.js (The five jobs). home.js has gone. site.css still supplies the header, footer, buttons and type for every page.
- The job lists and the rules for typed-in jobs now live in one file, solutions.js, shared by Home and the contact page (mybusiness.js). Change a job there and both pages change.
- Business types: "Accountant or bookkeeper" and "Consultant or adviser" were removed from the lists (MPAI does not sell to professional services). Estate or letting agents and dentists or clinics stay, on both Home and the contact page.
- The header button on Home reads "Pick your five jobs"; other pages keep "Tell me about your business".
- The form on Home sends to the same form service as before, with the same fields, marked "Home page". Without JavaScript the list still shows, with the email address in place of the form.

## Update (15/11/26, later): what software do you use?
- Home and the contact page now ask, optionally, what software the visitor runs their business on. The question and the list follow the business type, and every list ends with "Something else" and "Nothing, just email and spreadsheets".
- Picking one shows one plain line about how I'd work with it. No prices, nothing about how a link is made.
- The answer arrives in the enquiry email as a "software" line with its level beside it.
- The lists and wording are in solutions.js (SYSTEMS, SOFT_ASK, SOFT_LINE). The research, the four levels and the suggested prices are in CRM.md. The prices in CRM.md are not on the site.

## Update (15/11/26, evening): project tools and the linking price
- The software question now also offers to-do and project tools (Asana, monday.com, Trello, ClickUp, Notion, Microsoft Planner), and a second answer can be added with "Use something else as well?".
- New price on the pricing page, under set-up: linking software the client already uses is from £500, priced once Matthew has seen how they use it, and keeping a link working is from £100 a month on top of a care plan. The tool on Home and the contact page still never shows a price.
- The question builds itself from solutions.js (softPicker) and is styled by the .sw rules in site.css.

## Update (15/11/26, late): a sixth and seventh job, and linking priced per person
- Five jobs still come with the set-up. On Home and the contact page a visitor can now add a sixth and a seventh. Once five are chosen the list says each extra one is £200, for one person, and shows the running extra (£200 or £400 on top of the £1,000). This is the only price the list shows.
- The enquiry email has a new "extra jobs" line. The figures and wording are in solutions.js (BASE_JOBS, MAX_JOBS, EXTRA_PRICE, extraLine).
- The pricing page has a new "A sixth or seventh job" line, and linking software is now "from £500 per person".
- The contact page has its send bar back on phones (count and send button under the list), so a phone visitor can send fewer or more than five.

## Update (15/11/26, night): the £200 is for a simple job only
- The extra £200 applies only to a sixth or seventh job marked "Can do" from the ready-made list. A "Let's talk" job, or a job the visitor types in, is always priced separately, and the list and the pricing page both say so.
- The enquiry email's "extra jobs" line now splits the two: how many extra Can do jobs at £200, and how many jobs to price separately.

## Update (23/11/26): four-week trial, five jobs maximum, website prices
- Four-week trial: any one job for £250, for one person, paid before it starts, credited against the £1,000 if the client goes ahead with all five within 30 days. No limit on trial places. Drafts only, nothing sent without the client's OK, no automatic renewal.
- Home: the hero line, the "What it costs" box and the close now mention the trial. The send form asks "How would you like to start?" (all five, or try one job first); picking the trial shows a drop-down of the jobs on the list. The enquiry email gets a "start" line, and the subject starts "Trial request:".
- Pricing: a new "Try it first" card above the set-up, and a "Websites, as an extra" section: one page from £150, two to four pages from £350, five pages or more on request.
- Extra jobs removed: five is now the most a list holds, on Home and the contact page. Jobs a visitor types in are still quoted separately. Figures are in solutions.js (BASE_JOBS, MAX_JOBS, PILOT_PRICE).
- Websites stay a quoted extra (principle 5): no Websites menu item.
- Public pages no longer say Matthew is a surveyor (Home, About, and the "What is an LLM?" post).

## Update (23/11/26, later): before and after on the pricing page
- Under "Websites, as an extra": two before-and-after comparisons with a drag slider, an estate agent and a youth football club. Both are labelled as concepts, with names, places and contact details changed (Larkfield Homes, Sam, Riverside Youth FC, Townsend, 01234 567 890).
- Images are in images/work (agent-* and club-*), desktop and phone versions. The club "before" is a redrawn mock of the old site, not a screenshot.
- Before going live: get both clients' OK, including the agent's property and kitchen photos.
- (23/11/26, night) The club "before" is now a phone redraw of the real home page (crest, black menu bar, the same stock grass photo, the club name card), with names changed. The club comparison shows phone views at every screen size. A three-step "how I work" block sits above the comparisons: your business first, your message in your words, nothing that looks churned out by AI.

## Update (24/11/26): Websites page
- New page websites.html, in the menu after Pricing (Your business, How it works, Pricing, Websites, About, Blog) and in every footer.
- Order: headline "A website that brings in work", before and after (moved from Pricing), prices, a "send me your website, I'll tell you three things I'd fix" form (Formspree, subject "Website check:", source "Websites page"), then a close pointing to the four-week trial.
- Pricing keeps the three website prices with a link to the examples.
- Between 821px and 1100px wide the header button shows its short label so it stays on one line.

## Update (24/11/26, later): website work taken down
- The Websites page, the before and after sliders and the Websites menu item are off the site: both examples are concepts, not live sites. The work is kept in git history at commit ea7fc4f (restore with: git checkout ea7fc4f -- websites.html images/work).
- Still live: the four-week trial, five jobs maximum, the three website prices on Pricing, the surveyor wording removed, the club handover folder removed.

## Update (26/11/26): blog links and audio
- Every blog post links to about three other relevant posts, in the body text. A new post links out to three and gets a link from at least one older post.
- Every blog post has a listen.mp3 in Matthew's professional voice clone (ElevenLabs), with the same player block under the date. Scripts read dates in full and leave out buttons and source lines.
- External links cite original sources and stay followed; paid or affiliate links get rel="sponsored", sites not vouched for get rel="nofollow".
- The same rules are in the mpai-blog-writer skill.

## Update (02/12/26): AI | Websites switch, websites as an equal side
- This replaces "Websites stay a quoted extra (principle 5): no Websites menu item" (23/11/26) and the take-down of 24/11/26. Websites are now an equal side of the site.
- Every page has an AI | Websites switch in the header. On Home it is two buttons (aria-pressed) and also sits in the hero; on other pages it is two links to index.html#ai and index.html#websites.
- Home holds both sides. Each section in <main> has data-side="ai" or data-side="websites"; ids on the Websites side start "web-". A small script in the <head> picks the side from the address before the page draws, side.js does the switching (history entries, so Back and Forward work). Nothing is stored in the browser. Without JavaScript both sides show, one after the other. Default side: AI.
- The Websites side, in order: hero, before and after, what you get, how it works, prices, get in touch. Styles in websites.css; sliders and the form in websites.js.
- The form uses the same Formspree address as the AI side, with "side: Websites" and subject "Website enquiry:".
- Before and after: two made-up example businesses, Ashcombe Homes (estate agent) and Kingsmead Colts YFC (youth football club), labelled "Example project". Their before and after home pages are in work/ (noindex) and the images in assets/work/ are made from them with: node tools/shoot-work.js. No real names, photos or contact details: the phone numbers are Ofcom drama numbers and the emails use .example.
- To add a third example: copy one <article class="ba-case"> block on Home, add a before and after page under work/, add its name to tools/shoot-work.js and run it.
- Website prices on the Websites side match Pricing. Google Business Profile set-up is a separate price and Hosting and care is a monthly price: Google Business Profile set-up is £150 for one office; Hosting and care is from £10 a month (02/12/26). Both also appear on Pricing.
- Hosting and care covers hosting only (keeping the site online). Don't promise updates or changes under it until that is decided.
- On Home phones only one switch shows at a time: the hero switch while it is on screen, then the header switch in place of the header button.
- The Kingsmead "before" page is a generic dated club layout, deliberately not modelled on any real club's site.
- The footer line on every page now reads "AI set-ups and websites for small businesses in Brentwood and surrounding areas", and every footer has a Websites link.


## Update (02/12/26, later): Websites side palette
- The Websites side keeps the same layout, type and navy, but swaps the cool teal and mint for warm apricot, so the switch makes an obvious change.
- Tokens (site.css :root): apricot #F2B66D (accent: buttons, hero italic, the selected Websites switch), apricot-deep #E0963E (lines and borders only), apricot-ink #8F520E (small text and links on light backgrounds), apricot-wash #FBE7CC, warm-paper #F8F4EE, warm-line #E8DDCE, warm-soft #5C5650 (body text).
- Contrast: navy on apricot 9.6:1, apricot on navy 9.6:1, apricot-ink on warm paper 5.6:1, warm-soft on warm paper 6.6:1. Don't use apricot or apricot-deep for small text on a light background.
- How it works: websites.css swaps the shared tokens (mint, teal, paper, line, soft) on the Websites sections, header and footer while html[data-side="websites"], and warms the painted foot of the page. The AI side is unchanged.
- (02/12/26, later) Light and dark: the AI side stays dark (navy first screen and frame); the Websites side is light from top to bottom (sand hero #F3EADD, warm paper, light frame, navy footer text). On light backgrounds apricot is used for fills only (the switch, "After" labels, lines); text accents use apricot-ink and the main hero button is navy.
- (02/12/26, later) Websites hero photo: `images/hero-web.webp`, the AI desk photo with a sand wall, the laptop open and both screens showing a made-up bakery page (`work/millbrook/`, noindex). Same size and position as the AI photo, shaded into sand. It replaces the earlier browser and phone mock-up. How it was made is in ART-PROMPTS.md.
- (02/12/26) Phone: 07825 161824. A round phone button sits in the header at every size, just before the main button, and opens a small menu: Call, or WhatsApp (opens a chat with "Hi Matthew, I found you on mpai.site." ready to send). To fit it on desktop the header spacing was tightened slightly, and from 821 to 900px the header shows the M logo without the word MPAI (that width already overflowed before). The footer has the number and a WhatsApp link under the email; the contact page offers both too.

## Update (03/12/26): Websites side has its own page
- This replaces the parts of the 02/12/26 update that put the Websites side on Home. The Websites side is now its own page at /websites/ (websites/index.html), with one h1: "A website that wins you work".
- Home is the AI side only, with one h1: "More time for the work that matters", and a short "Need a new website as well?" teaser that links to /websites/.
- The AI | Websites switch is two plain links on every page: / and /websites/. The current side has aria-current ("page" on / and /websites/, "true" on the pages under the Websites side). side.js now only handles the one-switch-at-a-time rule on phones.
- Old links to /#websites go to /websites/, and old /#web-... links go to the same section on /websites/, via a small script in the home page's <head>.
- 404.html is served by GitHub Pages for any missing address, so every link and file in it starts with "/". It is noindex and not in sitemap.xml.
- Titles stay at 60 characters or fewer and descriptions at 160 or fewer. og:title, og:description, twitter:title and twitter:description match the page's title and description.

## Update (03/12/26): search engines and answer engines
- Each page carries hidden information for Google and AI tools (JSON-LD in the <head>): breadcrumbs on inner pages; Article details on blog posts; the AI set-up as a Service on How it works and Pricing; the website rebuild as a Service on /websites/ and Websites prices; MPAI as a ProfessionalService and the WebSite on Home; Matthew as a Person on About; FAQPage on both How it works pages.
- The prices in that hidden information are copies of the visible prices. If a price changes on Pricing, Websites prices, How it works or llms.txt, change the hidden copy on the same page too.
- The FAQPage information copies the visible questions and answers word for word. Change both together.
- llms.txt is a plain summary of the site for AI tools. Keep it in step with prices and pages.
- IndexNow: .github/workflows/indexnow.yml sends every sitemap URL to Bing and the other IndexNow engines on each push to main. The key file at the site root (c7536371326e5f30136da2a620fd1c9f.txt) must stay.
- "MPAI" is also the name of an unrelated standards body (mpai.community), so Home says plainly who this MPAI is (disambiguatingDescription), and llms.txt says the same.
- Areas (03/12/26): in person in Brentwood, Romford, Chelmsford, Basildon and Billericay, and across Essex and East London; the rest of the UK over Teams. Titles keep "Brentwood" (the Google Business Profile address); the hidden "areaServed" lists, llms.txt and Home's description for Google name the towns. Set the same areas as the service area on the Google Business Profile.

## Update (11/12/26): Where I stand on AI
- New page at /where-i-stand-on-ai/ (copy from where-i-stand-on-ai.md in OneDrive, mpai-site folder). The Substack sentence was dropped until there is a Substack. Review the page every few months and change "Last reviewed".
- Linked from every footer (both sides), from the home hero ("Worried about AI? Where I stand on it") and from the Hello, I'm Matthew block on Home. In sitemap.xml and llms.txt.

## Update (12/12/26): coaching, "done with you"
- A cheaper option under both arms. Done for you: Matthew builds it and is responsible for it working. Done with you: Matthew coaches, the owner does the work and runs it.
- Two matching pages, one per side, built from one layout so they read the same: /coaching/ (Claude for your own admin, AI side) and /websites/coaching/ (improving your own website content, Websites side). Not in the main menu or on Home, so the main offer stays clear.
- Signposts: a "Two ways to work with me" block on Pricing and Website prices, and a "Can I do some of it myself?" question on both How it works pages (visible and in the hidden FAQ data, word for word). Both pages are in sitemap.xml and llms.txt.
- Offer shape: one session (about 90 minutes), three sessions over about six weeks with questions by email for 30 days after, and a top-up session. All "from £TBC" until priced. No coaching prices in the hidden information for Google until they are set.
- Coaching pages show outcomes only, never tools, prompts or how a set-up is built.
- Pricing rule: price coaching by Matthew's time, so it doesn't undercut done for you; the three-session block stays close to the done-for-you price for the same result. Consider crediting coaching against a done-for-you build within 30 days.
- Coaching forms use websites.js with data-subject and data-tag on the form: subjects "Coaching enquiry (AI):" and "Coaching enquiry (Websites):".
- Client agreement line (add to the agreement): "Coaching. Coaching is guidance, training and feedback. You decide what to publish, send and set up, and you're responsible for your own website content and Claude set-up. Coaching doesn't include building, fixing or looking after anything for you; if you'd like that, I'll quote for it separately as done-for-you work."
- Before going live: replace every £TBC.
- (12/12/26, later) Coaching priced at £75 an hour on both sides: one session (an hour) £75, three one-hour sessions over about six weeks £225 (questions by email for 30 days after included), top-up session £75. Sessions changed from about 90 minutes to an hour to keep the prices simple. The coaching pages' hidden Service information now carries the same three prices; change both together.
- (12/12/26, later still) Three sessions is now £200 (was £225): three hours, taken in one go or split into three sessions over about six weeks, with questions by email for 30 days after. One session and top-ups stay £75 an hour.

## Concept (12/12/26): the finder, on branch claude/mpai-concept-finder-635hrm only
- An alternative version of the site for comparison. Not merged, not live. main is unchanged.
- Home leads with a three-question finder (comfort with tech and AI; learn it or have it done; budget for AI and for the website, as ranges). It recommends one or two options with a "why this fits you" line and links to a strand page with the answers in the address (#exp=..&diy=..&ai=..&web=..&level=..). Nothing is stored or sent unless the visitor presses "Send me this" on the form. No cookies, no analytics. Without JavaScript the finder card shows three links.
- Three strand pages: /coaching/ (both tracks on one page; /websites/coaching/ now points to it), /websites/, /ai-automations/ (new). Each has "See what the next level gets you": a table of the ladder (Try it, Learn it, Have it done, Keep it running) that opens at the visitor's level, with the next level up and the level below if they came in high.
- The five-jobs strike-through moved from Home to /ai-automations/. The finder is now Home's memorable element.
- One price file: data/offers.json (every price, the website rebuild floor and the website budget bands). After changing it run: node tools/apply-offers.js. It writes the prices into the four concept pages, their hidden Google data and the finder. llms.txt is still edited by hand.
- Prices on the concept: coaching is half the price of the same result done for you (decided 12/12/26). Session £125 (half of one AI job), ten hours of AI coaching £500 (half of the £1,000 set-up), ten hours of website coaching £625 (half of the £1,250 rebuild), both tracks £1,125; the first session counts towards the ten hours; £150 off done for you after the ten hours. Website rebuild floor £1,250; small sites (one page from £150, two to four from £350) stay as a level under it. Ads: coaching only (£125), no done-for-you ads prices until the Google certification is done.
- Done for you starts at £250 on the concept (decided 12/12/26): one-page website and Google Business Profile set-up raised from £150 to £250, matching "Solve it for me from £250". The £150 coaching credit is unchanged.
- Files: concept.css, concept.js (shared), finder.js (Home). The other pages (About, Blog, Pricing, How it works and so on) still use the old header.

## Concept 3 (13/12/26): want finder, two columns, on branch claude/concept-3-finder-bmop35 only
- An alternative version of the site for comparison with the live site. Not merged, not live. main is unchanged. Concept 2 (claude/mpai-concept-problem) was deleted at Matthew's request; its work lives on in this branch's history. Full plan and decisions: CONCEPT-3-PLAN.md.
- Coaching ("You do it, I coach you") and done for you ("I do it for you") are never mixed in one offer. Every result row shows both side by side; the visitor's answers only decide which column is highlighted.
- Home's first screen is a four-step finder, never a pop-up: what the business does, typed in the owner's own words and matched in the browser to the closest of 9 kinds of business (with a "Not right?" list to change it; nothing is sent), and team size; "I want..." wants (open-ended, website, AI, then ones for their type, each group with a "Something else" box); how hands-on (learn it / a bit of both / do it for me); budget for website and for AI separately. "Skip, just show me everything" goes to /your-options/#all.
- Answers travel in the page link only (#d=..&t=..&s=..&w=..&h=..&bw=..&ba=..). No cookies, no tracking, nothing sent until "Send me this", which opens /contact.html with the answers filled in (marked "budget unknown" where it applies). No pay button.
- Results (/your-options/): one row per want, both columns, then one honest "Take it further" line (coaching to the same job done for you with the £150 credit; free website check to coaching or a rebuild; rebuild to SEO set-up, Google Business Profile, ads, care plan; AI set-up to extra jobs then a care plan), an "Often chosen by [type]" box with up to two wants they didn't tick, and a cross-strand line. Open-ended wants give a starting point, not a price. Medium-risk wants say "Let's talk". "I don't know" budget: nothing highlighted, the cheapest first step on top. Every price says "from" and "No VAT added".
- Prices (decided 13/12/26): coaching intro £125, then £250 blocks, ten hours £895, both tracks £1,695, £150 off done for you after any paid coaching. AI done for you: base set-up from £500 (instructions and knowledge bank, inbox scan and interview, accounts connected safely, writing style and send rules, risk register and handover) plus £125 a job; +25% per extra person, both base and jobs, up to 10 people, then Let's talk. Base alone is a valid minimum. Websites: one page £150, two to four pages £350, rebuild £1,250, Google Business Profile £150, SEO set-up from £150, listings feed from £250, hosting £10 a month. Ads: Let's talk, not yet priced. The four-week trial is dropped.
- Data: data/offers.json (prices, team bands, budget bands) and data/wants.json (types, groups, 43 wants with coaching and done-for-you mapping, next steps and "often chosen" order per type). After changing either, run: node tools/apply-offers.js. It writes prices into the pages, the inline data, the hidden Google data and the no-JavaScript results. options.js holds the logic and runs in both the browser and Node.
- Concept 2 styles changed: ticked finder chips no longer show the strike-through (they show a tick instead); the "Send me this" panel on contact.html keeps its navy background inside main. Everything else is added, not changed. Images are concept 2's AI-made stand-ins; no new images.
- AI coaching per job (decided 13/12/26): the first AI job is the intro block plus one two-hour block (from £375); each extra AI job is a one-hour session, £100 (+25% per extra person), under the £125 done-for-you job price, so coaching always costs less than done for you. Ten hours of coaching (£895) replaces the hours once it is cheaper.
- 13/12/26: the "Two ways to get it, never mixed" section was removed from Home; the business list in step 1 became a text box with matching (matching words per kind are in data/wants.json, "match").
- 13/12/26: the wants are split into their own steps so each fits a laptop screen without scrolling: what you want from your website, what you'd like AI to take off your desk, then jobs for your kind of business (left out when there are none). The "Not sure where to start?" options sit at the top of the website and AI steps. Website and AI steps can be skipped; at least one want is needed by the last of them. The finder is now 5 or 6 steps. On a phone the AI step still scrolls (15 options).
- 13/12/26 (council review): website done for you now starts at the one-page price (one page £150, two to four pages £350, full rebuild £1,250 shown together); the £150 coaching credit is named once (the "a bit of both" line, or the first coaching row), other coaching rows say "Rather I did this one for you? I can, at the price beside it."; Home's "What happens next / five steps" is now "After you send it"; on phones the two options sit side by side in compact boxes and the AI step shows 9 options (3 starters + 6) with "Show 6 more"; "Add this" buttons have a clear name for screen readers.
- 13/12/26: the £150 coaching credit only applies to done-for-you work over £150 (price key coach_credit_over in data/offers.json).

## Concept (19/12/26): gallery look with scroll motion, in /concept-apple/ only
- An alternative look for comparison, not linked from the menu, not in sitemap.xml, noindex on both pages. The live pages are unchanged.
- Two pages: /concept-apple/ (AI side) and /concept-apple/websites/ (Websites side), sharing concept-apple/apple.css and apple.js. Words and prices are copied from the live pages.
- Look: taken from the Apple DESIGN.md in the public VoltAgent/awesome-design-md collection (MIT licence): big tight headlines, edge-to-edge tiles alternating black, white and light grey, pill buttons, a frosted bar that sticks to the top, no shadows except under photos. Not copied: Apple's name, logo, fonts or words. Inter replaces SF Pro. One accent per side, as the file asks: MPAI teal on the AI side, apricot on the Websites side.
- Scroll motion: the hero photo grows as you scroll, a sentence lights up word by word, the morning brief fills in line by line, the jobs slide sideways, the new website wipes across the old one, and the new phone page rises past the old one. Visitors who ask for reduced motion, or have no JavaScript, get the same content without the motion.
- Scroll speed: the pinned sections were lengthened about one and a half times after the first review, so each effect plays out more slowly.
- Example rebuilds, in /concept-apple/work/ only: Ashcombe Homes in the Airbnb style, Kingsmead Colts in the Wise style, Millbrook bakery in the Oura style (all from the same MIT collection; colours, fonts and words changed so none reads as a copy of the brand). The live example pages in /work/ are unchanged.
- Photos: the four Ashcombe houses and the Millbrook bread are made-up pictures generated on our own machine with stable-diffusion.cpp (MIT) and the Z-Image Turbo model (Apache 2.0), both free for commercial use. They show no real homes or people. The Websites header uses its own copy of the desk photo (concept-apple/assets/hero-web-concept.webp) with the rebuilt bakery on the laptop and phone; images/hero-web.webp is unchanged.
- tools/render_houses.py is the Blender fallback tried before the generator. Not used by any page; it can be removed if not wanted.
- If it is adopted: move the pages into place, swap the switch links, and check every other page against it.
