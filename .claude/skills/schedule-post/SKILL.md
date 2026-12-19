---
name: schedule-post
description: Sets up a Websites blog post on mpai.site to go live on a chosen weekday, the way the publisher in .github/scripts/publish-scheduled.mjs expects. Use for "schedule this post", "publish this on", "queue a blog post".
disable-model-invocation: true
---

# Schedule a Websites blog post

The post's words come first (the mpai-blog-writer skill writes them). This skill only
files a finished post so it goes live on its date.

## Ask Matthew

- The post's address (slug), short, lower case, hyphens: e.g. `one-page-per-service`.
- The date. It must be a weekday: the publisher only runs Monday to Friday, 08:30 to 17:30
  UK time, and publishes at about 09:00 (GitHub sometimes runs it late).
- Whether it depends on a page that isn't live yet (that page's address goes in "requires").

## Make the files

1. `_scheduled/<slug>/index.html`: copy the newest page in `websites-blog/` as the template
   and replace the words, title, description, canonical, og and twitter tags, and the
   Article JSON-LD. Where the date goes, write `{{DATE_DMY}}` (shown as dd/mm/yy) and
   `{{DATE_ISO}}` (for datePublished and dateModified): the publisher fills them in.
   Title 60 characters or fewer, description 160 or fewer.
2. `_scheduled/<slug>/card.html`: one line, the card for the list on the Blog page:
   `<li class="post"><p class="meta">{{DATE_DMY}}</p><h2><a href="../websites-blog/<slug>/">Title</a></h2><p>One-line summary.</p></li>`
3. Add `{ "slug": "<slug>", "date": "YYYY-MM-DD" }` to `_scheduled/schedule.json`, with
   `"requires": "/page/"` if needed.
4. Links: the post links to about three relevant live posts. Don't add links to it from
   older posts yet: they would point at a page that doesn't exist until the date.
   Add those after it goes live.
5. Audio: every post has a `listen.mp3` in Matthew's voice. Ask Matthew whether to make
   it now (it goes in `_scheduled/<slug>/`) or after it goes live.

## Check

Do a dry run, pretending it is 09:05 on the day:
`node .github/scripts/publish-scheduled.mjs --dry-run --ignore-hours --now=<date>T09:05:00Z`
It should say "Would publish: <slug>". Then open the page in a browser at phone and desktop
width, and use /before-after if anything about the look changed.

Nothing goes live until the branch is merged into main and the date arrives.
