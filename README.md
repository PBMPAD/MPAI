# How the site goes live

- **Hosting:** GitHub Pages, served from the `main` branch of this repository. The `CNAME` file holds the custom domain, mpai.site. The domain name itself is managed at Netlify, pointed at GitHub Pages; keep the Microsoft 365 email records in place.
- **Changes:** work on a branch, open a pull request, check it, then merge into `main`. GitHub Pages republishes within a few minutes. Don't push straight to `main`.
- **Forms:** every form posts to Formspree (the address is `FORM_ACTION` in `solutions.js`). Email notifications to Matthew are set in the Formspree dashboard. Each enquiry carries a "source" line, and enquiries from the Websites side also carry "side: Websites".
- **Search engines:** the thanks page is kept out of Google by its own robots meta tag. The `_headers` file only works on Netlify and does nothing on GitHub Pages.
- **Slider images:** the before-and-after images in `assets/work/` are made from the example pages in `work/` with `node tools/shoot-work.js`.

To change anything, open the folder in Claude Code and ask.
