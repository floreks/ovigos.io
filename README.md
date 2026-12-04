# ovigos.io

Source of [www.ovigos.io](https://www.ovigos.io/), the portfolio page of Sebastian Florek.

This branch (`gh-pages`) is the deployed site. GitHub Pages serves it as is, with no build step.

## Files

| File | Purpose |
|---|---|
| `index.html` | Page markup and styles. The content lives in a `<template>` element. `<div id="app">` holds a pre-rendered copy of the same content, so crawlers and readers without JavaScript get the full text. The runtime replaces it on load. |
| `app.js` | Page logic: state, the terminal, the animations. |
| `runtime.js` | Small template runtime with no dependencies. It renders the template against the page state and patches only what changed. |
| `favicon.png` | Site icon, 512 px. |
| `fonts/` | Self-hosted fonts (Bricolage Grotesque, Geist, Geist Mono, Instrument Serif) in latin and latin-ext subsets, `fonts.css` that declares them, and their SIL Open Font License texts. |
| `og.png` | Social preview image, 1200 × 630 px. |
| `robots.txt`, `sitemap.xml` | Search engine hints. |
| `llms.txt` | Plain-text summary for AI agents. Keep its facts in step with the page. |
| `CNAME` | Custom domain for GitHub Pages. |

## Run it locally

Any static file server works. The page loads its scripts by relative path, so serve the folder instead of opening `index.html` from disk.

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000/>.

## Deploy

Push to `gh-pages`. GitHub Pages publishes the branch within a minute or two.

## Template syntax

`runtime.js` understands a small set of constructs inside the template:

- `{{ path }}` reads a value returned by `renderVals()` in `app.js`. It is a dotted lookup, never an expression.
- `<sc-if value="{{ flag }}">` renders its children when the value is truthy.
- `<sc-for list="{{ items }}" as="item">` repeats its children for each item.
- `dc-onClick="{{ handler }}"` and similar attributes bind event handlers.

## Security

The page ships a Content-Security-Policy that allows only same-origin scripts, styles, fonts and images. It makes no third-party requests: no external scripts, no hosted fonts and no analytics. Keep it that way when editing: new logic goes in `app.js`, not in inline handlers.

## License

See [LICENSE](LICENSE).
