# ovigos.io

GitHub Pages serves this directory directly from the `gh-pages` branch at [www.ovigos.io](https://www.ovigos.io/). There is no build step. Open `index.html` in a browser to review the site locally.

## Maintaining the portfolio

- Edit the content, project links, structured data and inline pod illustration in `index.html`. The project notes and benchmark table work without JavaScript.
- `app.js` controls the cutaway, benchmark replay, Dashboard commit chart and local terminal simulation. Keep the replay values in sync with the table and the yearly counts in sync with the Dashboard summary.
- `style.css` covers the page, motion preferences and printing. The Geist, Geist Mono and Newsreader fonts and their licenses live in `fonts/`.
- Each page has one CV link in its header. Replace `Sebastian-Florek.pdf` with the public PDF built from the CV repository. Check the contact block and embedded links before publishing.
- The standalone case studies use `study.css` alongside the portfolio styles. When adding a study, link it from the relevant section, the profile’s `hasPart` list, `sitemap.xml` and `llms.txt`. Use the same author ID as the profile.
- Each page limits `connect-src` to the production robots.txt URL for Lighthouse. When testing on localhost, use the local origin for that directive in the test response only.
- Keep the plain text in `llms.txt`, the page metadata and the social preview in `og.png` consistent with the portfolio. Preserve `CNAME`, `robots.txt` and `sitemap.xml` when updating the design.

## Checks before publishing

Check all three pages at desktop and phone widths. Try the cutaway, benchmark replay, commit chart and terminal. With scripts disabled, check the project notes, links between pages and each header's CV download. Pages should load only local assets and produce no console errors.

## License

See [LICENSE](LICENSE).
