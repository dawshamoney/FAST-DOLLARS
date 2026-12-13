# Documentation site

MkDocs (Material theme). Content lives in `docs/`, one Markdown file per page.

## Build locally

```bash
pip install mkdocs-material
mkdocs serve      # http://127.0.0.1:8000
mkdocs build      # static site in ./site/
```

## Why a real site and not a PDF

Fab requires written documentation for Game Systems and Tools & Plugins products, in
English, covering "implementation, application, and modification of the product".
A hosted site beats a PDF for three practical reasons:

1. **Searchable.** A buyer looking up "save" finds `save-state.md` in one keystroke.
2. **Linkable.** You can paste a deep link into a support reply instead of "see page 14".
3. **Indexable.** These pages rank in Google for "unreal dialogue system save state",
   which is free traffic you do not pay Fab for.

## Structure

```
docs/
├── index.md             install + 5-minute quickstart
├── concepts.md          the five core objects
├── csv.md               the spreadsheet workflow
├── rtl.md               Arabic / Hebrew / Persian / Urdu
├── recipes/             30 copy-paste answers
│   └── index.md         the index (keep this in sync when adding pages)
└── reference/api.md     every public function
```

## Adding a page

1. Add the Markdown file under `docs/` (recipes go in `docs/recipes/`).
2. Add it to the `nav:` block in `mkdocs.yml`.
3. Add a row to `docs/recipes/index.md` if it is a recipe.

The deploy step (`mkdocs build --strict`) fails on a broken internal link, which is why
every link in `recipes/index.md` is verified before publishing.
