---
name: before-after
description: Shows Matthew a before and after of a change to how mpai.site looks, with the AI side next to the Websites side, on desktop and on a phone. Use before calling any change to the look done, or for "before and after", "compare the sides", "show me the change".
---

# Before and after, AI side next to Websites side

1. Work out "before": the commit the change started from. Usually `main`; if the change is
   already committed on this branch, use `main` too. If unsure, ask.
2. From the repository folder, run:
   `node tools/compare-sides.js <before> <scratchpad folder>/compare`
   It writes `compare-desktop.png` and `compare-phone.png`: rows are before and after,
   columns are the AI side (Home) and the Websites side (/websites/).
3. Open both images and look at them yourself first. Say in one or two plain lines what
   changed and whether anything looks broken (overlaps, cut-off text, missing images).
4. Send Matthew both images, side by side in one message, with that summary.
5. If the change was to a page other than Home or /websites/, say so: the script only shows
   those two. Take matching before and after screenshots of the changed page at 1280px and
   390px wide and send those too.

Don't call the change done until Matthew has seen the images.
