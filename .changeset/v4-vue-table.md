---
'@bhplugin/vue3-datatable': major
---

Version 4: a rewrite on a shared TypeScript core. The table looks and behaves the same as v3; the developer API changes. See docs/migration-v3-to-v4.md.

- `BhDataTable`, a generic component typed to your rows, with `v-model` for page, page size, sorting, search, column filters and selection.
- CSV export (`exportCsv()`), a `data-source` helper for server mode, `useDataTable()` for headless use, a Nuxt module and an experimental plugin API.
- Plain-CSS stylesheet driven by CSS variables, with an opt-in dark theme. Every class starts with `bh-`.
- Accessibility: `aria-sort`, labelled checkboxes, keyboard sorting and filter menus, labelled pagination.
- Cells, titles and messages always render as text; there is no HTML-string rendering.
