# Abhin Krishna · Personal portfolio

The site uses static HTML, CSS and JavaScript. The ZIP opens directly into the repository root. Keep the assets folder together with index.html.

## Local preview

Open index.html in a browser, or serve this directory over HTTP.

```sh
python3 -m http.server 8080
```

Visit [localhost on port 8080](http://localhost:8080). Pick another available port if necessary. Clipboard access works on localhost and HTTPS.

## GitHub Pages

1. Extract the archive and copy its contents into the root of the existing dearabhin.github.io checkout. Keep unrelated project folders and the checkout's Git history.
2. Check that index.html, CNAME, .nojekyll and assets/ are at the publishing root. The CNAME contains abhinkrishna.com.
3. Review the changes, commit and push to the branch currently used for Pages. No build or package installation is needed.
4. Check the home page, résumé download and custom 404 page on the domain. The original Google Analytics tag is enabled only on abhinkrishna.com and www.abhinkrishna.com.

## Editing

- Edit the text, social links, paper, contact data and project entries in index.html. Duplicate a project disclosure and choose web, neuro, hardware or nlp for data-group. Also update the structured data and llms files when changing content.
- The colors, responsive layout and typography live in index.css.
- assets/js/brain.js contains the renderer, GLSL shaders, depth calculations, drag and keyboard controls, signal animation and Canvas fallback. The geometry is bundled locally in assets/js/geometry.js. See CREDITS.md.
- assets/js/main.js handles navigation, filtering, counters, email and the illustrative spike animation. The animation is decorative and does not plot experimental results.
- Replace assets/abhin-krishna-resume.pdf to update the résumé. The original portrait is included.

## Controls

Drag horizontally on the brain or focus it and use arrow keys. Binary and Points draw the cortex. Signal rearranges the same samples into moving waves. Scrolling also morphs the brain into a signal. The pause button stops the continuous animations. Reduced motion starts paused. The color theme is remembered in local storage.

## Portfolio branding

The header, browser icons, Apple touch icon and social preview share the same AK path. The 1200 × 630 PNG in assets/og-image.png is used by Open Graph and X. The editable SVG is in assets/og-image.svg. The URL parameters version the artwork for caches.

All files are ready for GitHub Pages. To regenerate the exports after changing the header logo, use Node.js, Inkscape 1.4, ImageMagick 7 and installed Inter Regular and Bold fonts. Run `node tools/brand.mjs` from the project root. This optional command overwrites the icon and card exports.
