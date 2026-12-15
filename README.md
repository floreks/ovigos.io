# ovigos.io

GitHub Pages serves this directory directly from the `gh-pages` branch at [www.ovigos.io](https://www.ovigos.io/). There is no build step. Open `index.html` in a browser to review the site locally.

## Maintaining the portfolio

- Edit the content, project links, structured data and inline pod illustration in `index.html`. The project notes and benchmark table work without JavaScript.
- `app.js` controls the cutaway, benchmark replay, Dashboard commit chart and local terminal simulation. Keep the replay values in sync with the table and the yearly counts in sync with the Dashboard summary.
- `style.css` covers the page, motion preferences and printing. The Geist, Geist Mono and Newsreader fonts and their licenses live in `fonts/`.
- Both CV links download `Sebastian-Florek.pdf`. Replace that file with the public PDF built from the CV repository. Check the contact block and embedded links before publishing.
- Keep the plain text in `llms.txt`, the page metadata and the social preview in `og.png` consistent with the portfolio. Preserve `CNAME`, `robots.txt` and `sitemap.xml` when updating the design.

## Checks before publishing

Check the page at desktop and phone widths. Try the cutaway controls, benchmark replay, commit chart and terminal. Check the project notes and both CV links with scripts disabled. The page should load only local assets and produce no console errors.

## License

See [LICENSE](LICENSE).
