# Portfolio

A static, single-page portfolio. There is no build step: `index.html`, `styles.css`, `app.js` and `img/` are the whole site.

## Preview locally

```bash
python3 -m http.server 4173
```

Then open http://localhost:4173.

## Publish on GitHub Pages

1. Create a public repository named `<your-username>.github.io` and push this folder to its `main` branch.
2. In the repository, open Settings, then Pages, and set the source to "Deploy from a branch", branch `main`, folder `/ (root)`.
3. The site appears at `https://<your-username>.github.io` after a minute or two.

The empty `.nojekyll` file tells GitHub Pages to serve the files as they are.

## Editing

- Projects are the `<article class="case">` blocks in the "Selected work" section. Copy one to add a project.
- Experience entries are the `<li>` items in the timeline.
- Colours are the variables at the top of `styles.css`, with a dark-mode set under them.
