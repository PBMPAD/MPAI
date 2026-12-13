# Concept 3: the finder, with two clear options (plan for agreement, 13/12/26)

Nothing is built yet. This is the plan and the wants table for you to correct.

Branch: `claude/concept-3-finder-bmop35`, started from concept 2 (`claude/mpai-concept-problem`). main (the live site) and both earlier concept branches stay untouched.

Note on branch names: concept 2 is `claude/mpai-concept-problem` (its commits say "Concept 2"). It was built on top of `claude/mpai-concept-finder-635hrm`, which is concept 1, the three-question finder. I've treated "the homepage finder idea" as concept 1's finder carried into concept 2's look. Tell me if you meant the other way round.

---

## 1. What I read

| Source | What I took from it |
|---|---|
| BRIEF.md (main) | Brand colours, slogan, voice, the rules on prices, testimonials, sending, accessibility, before-and-after screenshots |
| Live site (main) | AI set-up £1,000 for five jobs; care plans £100 and £250 a month; Google Business Profile £150; hosting and care from £10 a month (hosting only); website check form |
| Concept 2 branch | Look and components (concept.css, concept.js), the strand pages (/coaching/, /websites/, /ai-automations/), data/offers.json and tools/apply-offers.js, the AI-made stand-in photos |
| OneDrive, "MPAI coaching framework (12-12-26).html" | Intro block £125, block £250, 10 hours £895, both £1,695, £150 graduate credit, five sessions per track, the AI and website menus, ads only after the website and tracking are ready |

What concept 2 mixes: the homepage form asks one "How would you like it fixed?" question and adds everything into one rough price, and each strand page offers "Show me how" and "Solve it for me" for the same problem with different rules on each page. Concept 3 keeps the two apart on every row.

---

## 2. Pages

| Page | What changes |
|---|---|
| Home `/` | Concept 2's problem form in the first screen is replaced by the four-step finder. The sections below it stay (what happens next, the two ways compared, Hello I'm Matthew, questions). "Show me how / Solve it for me" becomes "You do it, I coach you / I do it for you" everywhere. The two "real requests" cards become marked placeholders. |
| Results `/your-options/` (new) | Built in the browser from the answers in the link. Without JavaScript, and for Google, it shows every want with both columns at "from" prices. |
| Contact `/contact.html` | "Send me this" opens it with the answers filled in and editable, plus name, email and phone. Sends to the same Formspree address, subject "Finder enquiry:". The thanks page says I'll reply to arrange a free call. |
| `/coaching/`, `/websites/`, `/ai-automations/` | Kept from concept 2, but each page sells only its own thing. Coaching shows coaching prices only, with one "Take it further" line at the foot. Websites and AI show done-for-you only, with one line pointing to coaching. Prices come from offers.json. |
| Everything else | Inherited from concept 2 unchanged. |

---

## 3. The finder (Home, first screen)

- Four steps, one at a time, in a card in the hero. Progress: "Step 2 of 4" plus a bar (concept 1's `.fd-bar`, already in concept.css). Back button on steps 2 to 4. "Skip, just show me everything" under the card, linking to `/your-options/#all`.
- Step 1: business type (9 tappable cards) and team size (4 tappable answers). No law firms, accountants or surveyors.
- Step 2: tick any. Open-ended first, then Website, then AI, then "For your business" (the bespoke wants for the type picked in step 1). A "Something else" text box under each group. Groups collapse on phones, open-ended and the bespoke group open by default.
- Step 3: Learn it myself / A bit of both / Do it for me.
- Step 4: budget, asked only for the side they ticked something on (website, AI or both). Open-ended "website" counts as website; the other three open-ended wants count as AI.
- On "Show my options" the page goes to `/your-options/#t=trades&s=1&w=web_enq,ai_inv&h=coach&bw=250-1k&ba=dk&o1=...` (typed text is in the link too). No cookies, no analytics, nothing sent until "Send me this".
- Without JavaScript the card shows the "show me everything" link and a link to the contact form.

---

## 4. The results page

Order, top to bottom:
1. Your answers in one line, with "Change my answers" (back to Home with the finder filled in from the link).
2. Only when a budget is "I don't know": a "Your easiest first step" card with the cheapest step that fits their wants (the free website check, the £125 AI intro block or a free call).
3. One row per want ticked, grouped as in step 2. Two columns on every row: "You do it, I coach you" and "I do it for you". One column is highlighted (border and a "Suits you" tag); the other is never hidden or greyed out.
4. Under each row, one "Take it further" line (rules in section 6).
5. A coaching total line, only when it's honestly cheaper: "All the coaching above is X blocks. 10 hours for £895 covers it."
6. "Often chosen by [type]" box: up to two wants marked Core for their type that they didn't tick, each with an "Add this" button.
7. The cross-strand line (website only: one line on what AI could take off their plate; AI only: one line on what their website could bring in).
8. "Send me this" button. No pay button.

Highlight rules:
- Learn it myself: coaching column.
- A bit of both: coaching column, with "Your £150 coaching credit comes off if you'd like me to do it for you later."
- Do it for me: done-for-you column.
- Budget "I don't know" on a side: rows on that side show both columns at "from" prices with nothing highlighted. Never defaults to coaching.
- Budget below the done-for-you starting price (for example "Under £250" with a website rebuild): done for you stays highlighted if they chose it, with one plain line underneath: "Done for you starts at £1,250. Coaching fits a smaller budget." Nothing is moved or hidden.
- Budget "Not needed right now": rows still show, with a line at the top: "No rush. Here's where you'd start when you're ready."

Price rules:
- Every price says "from" and "No VAT added" (once per row, on the price line).
- Open-ended wants show a starting point, not a price (except the £125 AI intro block, which you named as the starting point).
- Medium-risk wants show "Let's talk" in both columns.
- "Something else" text: a row with their words and "Let's talk" in both columns.
- Done-for-you AI price follows team size: Just me from £1,000; 2 to 4 from £1,250; 5 to 10 from £2,300; 11 or more "Let's talk". (See question 4.) The first five low-risk AI and bespoke wants are "one of your five jobs"; the sixth onwards show "+£250 a job".
- Coaching: the first coaching row in each side carries the £125 intro; the rows after it show blocks only, so the intro is never counted twice.

---

## 5. Data files

`/data/offers.json`: every price, one place. `node tools/apply-offers.js` (concept 2's script, extended) writes them into the pages, their hidden Google data and the no-JavaScript results table. llms.txt stays hand-edited (I'll update it this once).

| Key | Price |
|---|---|
| coach_intro | £125 (2 hours) |
| coach_block | £250 (2 hours) |
| coach_ai_job | £100 (1 hour, each extra AI job, added 13/12/26) |
| coach_10h | £895 |
| coach_bundle | £1,695 (AI and website, 20 hours) |
| coach_credit | £150 off done for you |
| coach_credit_over | credit applies only to done-for-you work over £150 (decided 13/12/26) |
| coach_credit | capped at what the client has paid for coaching, up to £150 (decided 13/12/26, after the intro block became the £125 way in and one page went to £200) |
| web_self coaching | one session, not two, so coaching is never dearer than done for you (decided 13/12/26) |
| ai_setup_sole | from £1,000 (five jobs, one person) |
| ai_person_small | +£250 per extra person, 2 to 4 people |
| ai_team_setup | £500 one-off, 5 to 10 people |
| ai_person_team | +£200 per extra person, 5 to 10 people |
| ai_team_large | bespoke, 11 or more |
| ai_extra_job | £250 each low-risk job beyond five |
| web_check | free |
| web_rebuild | from £1,250 |
| web_gbp | £150 for one office (live site) |
| web_seo | quoted after the free check (no price exists yet) |
| ads_care | from £150 a month |
| ai_care_maint | £100 a month |
| ai_care_growth | £250 a month |
| web_hosting | from £10 a month (hosting only) |
| free_call | free, 20 minutes |

`/data/wants.json`: one entry per want with `id`, `text` (as shown in the finder), `result_text` (as shown on the results page), `group`, `types`, `core_for`, `risk`, `covered_by`, `coach_blocks`, `dfy_key`.

This file is public (anyone can open /data/wants.json). So `covered_by` uses the outcome names from the site ("Invoices sent and chased"), never skill, prompt or plug-in names.

---

## 6. "Take it further" lines (one per row, below it)

| What they asked for | The one line underneath |
|---|---|
| Coaching (any row) | "Rather I did it for you? I'll take the £150 coaching credit off." |
| Free website check | "After the check: website coaching from £125, or a rebuild from £1,250." |
| AI intro block | "Liked it? 10 hours of coaching is £895, or I can set it up for you from £1,000." |
| Website rebuild | The first one they haven't already got, in this order: SEO set-up, then Google Business Profile £150, then ads add-on from £150 a month, then hosting and care from £10 a month. |
| AI set-up, under five jobs ticked | "Your set-up covers five jobs. You've picked N, so you can add M more at no extra cost." |
| AI set-up, five or more ticked | "Each job after five is £250. A care plan keeps it all running from £100 a month." |
| Google Business Profile | "Add the website rebuild from £1,250 so the people Google sends you can get in touch." |
| Let's talk rows | None (the call is the next step). |

Upsells always sit below what they asked for. No countdowns, no "only 2 places left", no "don't miss out".

---

## 7. The wants table (please correct)

Types: Tr = Builders and trades, Pro = Professional services, Sup = Business support, Per = Personal services and leisure, Sh = Shops, Ag = Estate and letting agents, He = Health, IT = IT, marketing and media, Oth = Something else.

Coaching column: "Intro" = £125 intro block; "+1" = one £250 block. So "Intro +1" reads on the page as "Intro £125 + 1 block £250, from £375".

Done-for-you column for AI and bespoke rows: "Set-up" = "One of five jobs in your AI set-up, from £1,000" (or the team price from step 1).

### Open-ended (all types; starting point, no price)

| id | Finder wording | Results wording | Coaching column | Done-for-you column |
|---|---|---|---|---|
| o_web | I just want to know how to make my website better | Making your website better | Free website check, then website coaching | Free website check, then a rebuild quote |
| o_ai | I just want to get started with AI | Getting started with AI | AI intro block, £125 | Free 20-minute call to pick your first jobs |
| o_copilot | I've tried Copilot and want AI that does the work properly | AI that does the work properly | Free 20-minute call | Free 20-minute call |
| o_time | I want more time back, but I'm not sure where it goes | Finding where your time goes | Free 20-minute call | Free 20-minute call |

"Copilot" appears only in the finder option. The results page, the form email subject line and everything else use "AI that does the work properly".

### Website (all types)

| id | Want | Risk | Core for | Covered by | Coaching | Done for you |
|---|---|---|---|---|---|---|
| web_enq | I want my website to bring in more enquiries | Low | Tr, Sup, Oth | Rebuild; coaching sessions 1 and 2 | Intro +1 (£375) | Website rebuild from £1,250 |
| web_google | I want to show up higher on Google and in Maps | Low | Tr, Per, Sh, Ag, He | Google Business Profile; SEO set-up; coaching session 3 | Intro +1 (£375) | Google Business Profile £150, SEO set-up quoted after your free check |
| web_ai | I want to be recommended when people ask ChatGPT or Google's AI | Medium | none | Rebuild; SEO set-up | Let's talk | Let's talk |
| web_words | I want my words to sell what I do better | Low | Pro, IT | Rebuild; coaching session 2 | Intro +1 (£375) | Website rebuild from £1,250 |
| web_ads | I want my ads to bring in more leads | Medium | none | Ads add-on, only once the site and tracking are ready | Let's talk | Let's talk |
| web_self | I want to update my site myself | Low | none | Coaching menu A | Intro +2 (£625) | Website rebuild from £1,250, on a platform you can edit |
| web_reviews | I want more good reviews | Low | Per, He | Google Business Profile; coaching menu B | Intro +1 (£375) | Google Business Profile £150, with a review link |
| web_phone | I want my site to look right on phones | Low | none | Rebuild; coaching menu A | Intro +1 (£375) | Website rebuild from £1,250 |

### AI (all types)

| id | Want | Risk | Core for | Covered by | Coaching | Done for you |
|---|---|---|---|---|---|---|
| ai_email | I want my emails under control | Low | Pro, IT, Oth | Claude knows your business; replies drafted | Intro +1 (£375) | Set-up |
| ai_paper | I want paperwork and quotes done faster | Low | Tr, Sup | Paperwork ready to go | Intro +1 (£375) | Set-up |
| ai_inv | I want invoices out and paid on time | Low | Tr, Sup, IT, Oth | Invoices sent and chased | Intro +1 (£375) | Set-up |
| ai_calls | I want calls and meetings turned into actions | Low | Pro, IT | Meetings and calls turned into actions | Intro +1 (£375) | Set-up |
| ai_day | I want to start each day knowing what matters | Low | Pro | Your day, briefed | Intro +1 (£375) | Set-up |
| ai_files | I want my team working from the same files | Low | none | Shared company files | Intro +1 (£375) | Set-up (needs 2 or more people) |
| ai_enq | I want enquiries answered fast | Low | Tr, Ag, Sup | Enquiries answered, drafted for you | Intro +1 (£375) | Set-up |
| ai_updates | I want clients kept updated without them chasing me | Low | none | Client updates | Intro +1 (£375) | Set-up |
| ai_exp | I want expenses and mileage sorted | Low | none | Staff expenses, calculated (coming soon) | Intro +1 (£375) | Set-up |
| ai_book | I want bookings and appointments confirmed | Low | Per, He | Booking confirmations | Intro +1 (£375) | Set-up |
| ai_bills | I want supplier bills checked and paid on time | Medium | none | Supplier bills checked, due list | Let's talk | Let's talk |
| ai_pitch | I want a pitch or presentation for a big client | Low | IT | Presentations built for each client (coming soon) | Intro +1 (£375) | Set-up |

### For your business (shown only for the type picked)

| id | Want | Types | Risk | Core for | Covered by | Coaching | Done for you |
|---|---|---|---|---|---|---|---|
| b_photos | I want job photos filed to the right job | Tr, Sup | Low | Tr | Job photos filed | Intro +1 (£375) | Set-up |
| b_sheets | I want job sheets and snagging lists done on site | Tr | Low | Tr | Job sheets as tidy PDFs | Intro +1 (£375) | Set-up |
| b_siterep | I want site reports written from my notes | Tr | Medium | none | Reports drafted from notes | Let's talk | Let's talk |
| b_insurer | I want insurer jobs tracked from instruction to payment | Tr | Medium | none | Bespoke | Let's talk | Let's talk |
| b_tender | I want contracts and tenders written faster | Tr, Pro, Sup | Medium | none | Paperwork ready to go, plus your checks | Let's talk | Let's talk |
| b_deadlines | I want client deadlines and renewals tracked | Pro, Sup | Medium | Pro | Reminders in your brief | Let's talk | Let's talk |
| b_chase | I want clients chased for their paperwork | Pro, Ag | Low | Pro, Ag | Polite chasers drafted | Intro +1 (£375) | Set-up |
| b_reports | I want client reports done faster | Pro, IT | Low | IT | Reports drafted from your notes | Intro +1 (£375) | Set-up |
| b_rotas | I want staff rotas and timesheets sorted | Sup, Per, Sh | Medium | Sup | Bespoke | Let's talk | Let's talk |
| b_noshow | I want fewer no-shows | Per, He | Low | Per, He | Booking reminders | Intro +1 (£375) | Set-up |
| b_takings | I want my takings summarised each month | Per, Sh | Low | Sh | Monthly figures | Intro +1 (£375) | Set-up |
| b_hours | I want my opening hours and offers right everywhere | Per, Sh, He | Low | Sh, He | Google Business Profile | Intro +1 (£375), website track | Google Business Profile £150 |
| b_members | I want members and parents kept in the loop | Per | Low | Per | Client updates (no children's details kept) | Intro +1 (£375) | Set-up |
| b_highlights | I want match highlights and team sheets made | Per | Medium | none | Bespoke | Let's talk | Let's talk |
| b_posts | I want product descriptions and social posts written | Per, Sh | Low | Sh | Drafted in your own voice | Intro +1 (£375) | Set-up |
| b_listings | I want property listings written for the portals | Ag | Low | Ag | Listings drafted from your notes and photos | Intro +1 (£375) | Set-up |
| b_progress | I want sales progression tracked | Ag | Medium | Ag | Bespoke | Let's talk | Let's talk |
| b_vendors | I want vendors and landlords updated weekly | Ag | Low | Ag | Client updates | Intro +1 (£375) | Set-up |
| b_feed | I want my listings feed on my own website | Ag | Medium | none | Website work, linked to your property software | Let's talk | Let's talk |

Health rows carry one line: "Bookings and reviews only. Nothing that touches patient records."

Core per type, for the "Often chosen" box (up to two shown that they didn't tick):
Tr: ai_paper, ai_inv, b_photos, web_google. Pro: ai_email, ai_calls, b_chase, b_deadlines. Sup: ai_inv, ai_enq, b_rotas, web_enq. Per: ai_book, b_noshow, b_members, web_reviews. Sh: web_google, b_hours, b_posts, b_takings. Ag: b_listings, b_vendors, ai_enq, b_progress. He: ai_book, b_noshow, web_google, b_hours. IT: ai_calls, b_reports, ai_pitch, web_words. Oth: ai_email, ai_inv, web_enq.

---

## 8. Look and feel

- Everything from concept 2's concept.css: colours, Archivo headings, Atkinson Hyperlegible body, buttons, cards, chips, spacing, motion. Coaching uses concept 2's mint "coach" strand colour, done for you uses teal (AI) or apricot (website), so the two columns read as different things.
- Built from existing pieces: finder steps from `.fd-*` (concept 1's finder, still in concept.css), answers from `.how-o` and `.chip`, the two columns from `.cmp-c`, rows from `.est-row`, the "Often chosen" box from `.note`.
- Images: concept 2's own only (sky.jpg, the two high street stand-ins, matthew.webp, the made-up example sites in assets/work). No new pictures.
- Styles I expect to change, to be listed in full when built: a highlighted state for `.cmp-c` (border and tag), and a narrower phone layout for the two columns (stacked, coaching first, highlighted one marked). Nothing else planned.

---

## 9. Checks before I call it done

- Before and after, side by side: concept 2 against concept 3, AI side next to the Websites side, on desktop and on a phone. Also the results page for three sample visitors (a sole-trader builder who wants it done, a salon owner learning it, and an agent who doesn't know their budget).
- Keyboard only, screen reader labels, focus visible, reduced motion, 320px wide, no JavaScript.
- A search of every page for: surveyor, accountant, law firm, solicitor, Copilot (outside the one finder option), ChatGPT (outside the one website want), employer and client names, countdown or pressure wording, emojis.
- Every price on every page matches offers.json.

---

## 10. Questions before I build

1. **Your brief was cut off** at "ACCESSIBILITY AND P". Please send the rest. Until then I'll follow concept 2's accessibility standard.
2. **Fonts.** Concept 2 uses Archivo for headings; BRIEF.md says Space Grotesk. You asked for concept 2's fonts, so I'll use Archivo unless you say otherwise.
3. **"Others like you also chose".** There's no real data behind it yet, so it would be an invented claim. I suggest "Often chosen by [builders and trades]", meaning your judgement of what usually helps. OK?
4. **AI team prices.** I've read them as: 2 to 4 people, £1,000 + £250 per extra person (2 people from £1,250); 5 to 10 people, £1,000 + £500 team set-up + £200 per extra person (5 people from £2,300). Right?
5. **Google Business Profile**: £150 (live site) or £250 (concept 2)? And do the one-page (£150 or £250) and two-to-four-page (£350) websites stay as cheaper options under the £1,250 rebuild?
6. **SEO set-up has no price** anywhere. "Quoted after your free check", or give me a "from" price?
7. **Ads.** Concept 2 says no done-for-you ads until the Google certification is done. Is it done? If not, the ads add-on stays out of the "Take it further" chain and ads stays "Let's talk".
8. **The £150 credit**: after any coaching, or only after the 10 hours? Any time limit (concept 2 had none; the live trial uses 30 days)?
9. **Four-week trial (£250)**: keep it on the AI page, or drop it in concept 3?
10. **Medium-risk list.** I've marked these "Let's talk": being recommended by AI tools, ads, supplier bills paid, site reports, insurer jobs, contracts and tenders, deadlines and renewals, rotas and timesheets, match highlights, sales progression, the listings feed. Move any you're happy to price.
11. **The "Covered by" column** uses outcome names only, because /data/wants.json is public. OK?
12. **The two "real requests" cards** on concept 2's Home (an estate agency, a licensing firm) describe real clients. I'll change them to marked placeholders. OK?

Rule check: "stay where I know the problem". Several bespoke wants (insurer jobs, match highlights, sales progression, the listings feed) aren't jobs you've built yet, so they're "Let's talk" rather than priced.

---

## 11. Decisions from the interview (13/12/26)

These replace anything above that disagrees.

- **Fonts**: Archivo headings, as concept 2.
- **"Others like you also chose"** is called "Often chosen by [type]".
- **AI done for you is now a base plus jobs.**
  - The base is always included and can be bought on its own: £500. It covers Claude knowing your business (inbox scan and interview, instructions), your files in one place (knowledge bank), your accounts connected safely (privacy settings checked), your writing style and what may go out without you, a list of risks you sign off, and a handover. With the base alone an owner can draft emails and ask questions about their inbox, with context and safety.
  - Each automation: £125.
  - Each extra team member adds 25% to the whole price (base and jobs), up to 10 people. 11 or more: Let's talk.
  - Shown as the lowest price in the band: Just me ×1, 2 to 4 ×1.25, 5 to 10 ×2.
  - The £250 "job beyond five" rule and the four-week trial are dropped.
- **Coaching** also adds 25% per extra person in the sessions.
- **Google Business Profile**: £150. **SEO set-up**: from £150. **Small websites stay**: one page from £150, two to four pages from £350, rebuild from £1,250.
- **Ads**: Let's talk, and left out of the "Take it further" chain until the Google certification is done. The rebuild chain is SEO set-up, then Google Business Profile, then hosting and care.
- **£150 coaching credit**: after any paid coaching.
- **Now priced** (were Let's talk): supplier bills (checked and listed for you to pay; nothing paid by AI), deadlines and renewals, being recommended by Google and AI tools (part of SEO set-up from £150; a long-term investment, set up to best practice, nothing instant), and the listings feed on their own website (from £250).
- **Still Let's talk**: ads, site reports, contracts and tenders, rotas and timesheets, sales progression, insurer jobs, match highlights.
- **The two "real requests" cards** on Home are removed.
- **Comparison**: concept 3 is compared with the live site only, not concept 2. The concept 2 branch is deleted once concept 3 is pushed (its work stays in concept 3's history).
- **The cut-off end of the brief** is ignored.

## How a website's size and price get agreed (decided 13/12/26, interview after the council review)
- Before the call: the client sends their web address and Matthew does the free website check.
- On the free call: the size (one page, two to four pages, full rebuild) is agreed using what the check found.
- Before any payment: the client signs a short agreement listing the pages, the price and what's included.
- If the job grows (another page, a booking system): Matthew prices the extra first; nothing extra is charged without a yes.
- Said on the Websites page under the prices.
