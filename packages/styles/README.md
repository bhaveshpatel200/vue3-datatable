# Data table styles

One plain-CSS stylesheet for the table. It isn't published on its own: the Vue package ships a copy as `style.css`.

## How theming works

The stylesheet has three layers:

1. **Theme tokens** (`--bh-primary`, `--bh-text`, …): about 15 values that restyle the whole table. Set them anywhere: on `:root`, on a wrapper element, or on one table.
2. **Component tokens** (`--bh-header-bg`, `--bh-page-button-size`, …): each one defaults to a theme token. Change them only for fine control, on `.bh-datatable` or on a class you add to it.
3. **Rules**: they read component tokens only.

With no tokens set, the table looks exactly like v3.

### Examples

A new brand color:

```css
:root {
    --bh-primary: #0d9488;
}
```

A fully restyled table in a few lines:

```css
.orders-table {
    --bh-primary: #7c3aed;
    --bh-text: #1f2937;
    --bh-surface: #f5f3ff;
    --bh-border: #ddd6fe;
    --bh-radius: 0.5rem;
    --bh-spacing: 0.75rem; /* denser cells, pagination and menus */
    --bh-font-family: 'Inter', sans-serif;
}
```

Dark mode: add the class `bh-theme-dark` to the table, or `bh-theme-auto` to follow the system setting. Both only set theme tokens, so your own token overrides still apply on top.

One detail at component level:

```css
.bh-datatable {
    --bh-header-font-weight: 600;
    --bh-page-button-radius: 0.375rem; /* square-ish page buttons */
}
```

## Theme tokens

| Token | Default | Used for |
| --- | --- | --- |
| `--bh-primary` | `#4361ee` | Checked checkboxes, active page, active sort arrow, loader, keyboard focus |
| `--bh-on-primary` | `#fff` | Text and check marks on the primary color |
| `--bh-text` | `#0e1726` | All text. The filter menu also follows it once it's set. |
| `--bh-text-muted` | `#4b5563` | Page buttons |
| `--bh-bg` | `#fff` | Inputs, dropdowns, filter menu, page buttons, checkbox boxes |
| `--bh-surface` | `#f6f7fa` | Header, footer, sticky columns, row separators, loading overlay |
| `--bh-border` | `#e0e6ed` | Input borders, striped rows, filter button |
| `--bh-hover` | `#f9fafb` | Row hover |
| `--bh-active` | `#f3f4f6` | Filter menu hover and selected item, skeleton rows |
| `--bh-shadow-color` | `rgb(0 0 0 / 0.1)` | Filter menu shadow |
| `--bh-radius` | `0.25rem` | Corners of the table, inputs and checkboxes. The menu uses 1.5×. |
| `--bh-spacing` | `1rem` | Cell padding, pagination spacing, menu items. Scale it for density. |
| `--bh-font-family` | inherited | The table's font |
| `--bh-font-size` | `0.875rem` | Body and filter text |
| `--bh-line-height` | `1.25rem` | Body and filter text |

Buttons, inputs and dropdowns keep the browser's own control font by default, as in v3. Add the class `bh-inherit-font` to the table to make them use the table's font.

## Component tokens

| Group | Tokens |
| --- | --- |
| Table | `--bh-table-bg`, `--bh-header-bg`, `--bh-header-color`, `--bh-header-font-weight`, `--bh-footer-bg`, `--bh-row-border-color`, `--bh-row-striped-bg`, `--bh-row-hover-bg`, `--bh-cell-border-color`, `--bh-sticky-bg`, `--bh-cell-padding-y`, `--bh-cell-padding-x`, `--bh-compact-cell-padding-y`, `--bh-compact-cell-padding-x`, `--bh-container-radius` |
| Sorting | `--bh-sort-color`, `--bh-sort-active-color`, `--bh-sort-gap` |
| Inputs | `--bh-control-bg`, `--bh-control-color`, `--bh-control-border`, `--bh-control-radius`, `--bh-control-focus-ring`, `--bh-focus-outline`, `--bh-filter-height`, `--bh-filter-button-bg`, `--bh-filter-button-color`, `--bh-filter-button-hover-color` |
| Filter menu | `--bh-menu-bg`, `--bh-menu-color`, `--bh-menu-radius`, `--bh-menu-shadow`, `--bh-menu-item-hover-bg`, `--bh-menu-width`, `--bh-menu-font-size` |
| Checkbox | `--bh-checkbox-size`, `--bh-checkbox-bg`, `--bh-checkbox-border`, `--bh-checkbox-radius`, `--bh-checkbox-checked-bg`, `--bh-checkbox-mark`, `--bh-checkbox-column-width` |
| Loading | `--bh-loading-min-height`, `--bh-overlay-bg`, `--bh-loader-color`, `--bh-loader-size`, `--bh-skeleton-bg`, `--bh-skeleton-shine`, `--bh-skeleton-height`, `--bh-skeleton-row-height` |
| Pagination | `--bh-pagination-padding-y`, `--bh-pagination-gap`, `--bh-page-gap`, `--bh-page-button-size`, `--bh-page-button-radius`, `--bh-page-button-bg`, `--bh-page-button-color`, `--bh-page-button-border`, `--bh-page-button-active-bg`, `--bh-page-button-active-color`, `--bh-page-button-disabled-opacity`, `--bh-transition-duration` |

The `--_bh-*` names are private and may change. Don't set them.

## Markup contract

The Vue components must render this structure and these classes. Every class starts with `bh-`. Classes in square brackets are only present in that state.

```html
<div class="bh-datatable [bh-theme-dark | bh-theme-auto] [bh-inherit-font]">
    <div class="bh-table-responsive [bh-loading]" style="height: …  (only with a sticky header)">
        <table class="bh-table bh-table-striped bh-table-hover [bh-table-bordered] [bh-table-compact]">
            <thead [class="bh-sticky-header"]>
                <tr>
                    <th class="bh-checkbox-cell [bh-sticky-top] [bh-sticky-col]">
                        <div class="bh-checkbox">
                            <input type="checkbox" />
                            <div>
                                <svg class="bh-check">…</svg>
                                <svg class="bh-indeterminate">…</svg>
                            </div>
                        </div>
                    </th>
                    <th class="[bh-sortable] [bh-sticky-col] [bh-sticky-offset]" style="width / min-width / max-width">
                        <div class="bh-header-cell {headerClass}">
                            Title
                            <span class="bh-sort">
                                <svg width="16" height="16" viewBox="0 0 14 14">
                                    <polygon class="[bh-active]" points="3.11,6.25 10.89,6.25 7,1.75" fill="currentColor" />
                                    <polygon class="[bh-active]" points="7,12.25 10.89,7.75 3.11,7.75" fill="currentColor" />
                                </svg>
                            </span>
                        </div>
                        <div class="bh-filter">
                            <input class="bh-form-control" />  (or <select class="bh-form-control"> for boolean columns, with no button)
                            <button type="button"><svg class="bh-filter-icon" width="24" height="24">…</svg></button>
                            <div class="bh-filter-menu">
                                <div class="bh-filter-menu-list">
                                    <button type="button" class="[bh-active]">Contains</button>
                                </div>
                            </div>
                        </div>
                    </th>
                </tr>
            </thead>
            <tbody>
                <tr class="{rowClass} [bh-clickable]">
                    <td class="bh-checkbox-cell [bh-sticky-col]">(same checkbox as above, with only svg.bh-check)</td>
                    <td class="{cellClass} [bh-sticky-col] [bh-sticky-offset]">…</td>
                </tr>
                <tr class="bh-skeleton-row"><td><div class="bh-skeleton-box"></div></td></tr>
            </tbody>
            <tfoot [class="bh-sticky-footer"]>(same as thead, without filters)</tfoot>
        </table>
        <div class="bh-loader-overlay"><svg class="bh-loader" width="84" height="84">…</svg></div>
    </div>
    <div class="bh-pagination [bh-loading]">
        <div class="bh-pagination-inner">
            <div class="bh-pagination-info">
                <span class="bh-pagination-text">Showing 1 to 10 of 50 entries</span>
                <select class="bh-pagesize">…</select>
            </div>
            <div class="bh-pagination-number">
                <button type="button" class="bh-page-item bh-first-page [bh-disabled]">…</button>
                <button type="button" class="bh-page-item bh-previous-page [bh-disabled]">…</button>
                <button type="button" class="bh-page-item [bh-active bh-disabled]">1</button>
                <button type="button" class="bh-page-item bh-next-page [bh-disabled]">…</button>
                <button type="button" class="bh-page-item bh-last-page [bh-disabled]">…</button>
            </div>
        </div>
    </div>
</div>
```

Notes for the components:

- The filter icon keeps its `width="24" height="24"` attributes; CSS sets only its width, as in v3.
- The current page button gets both `bh-active` and `bh-disabled`, as in v3.
- The checkbox header cell gets `bh-sticky-top` with a sticky header and `bh-sticky-col` with a sticky first column. The first data column gets `bh-sticky-col`, plus `bh-sticky-offset` when there's a checkbox column.
- Plugins may add `headerAttrs` and `cellAttrs` to cells. Components bind them as-is.

## Differences from v3

The default look is identical. These intentional changes only show in specific states:

| What | v3 | v4 |
| --- | --- | --- |
| Unprefixed classes | `active`, `disabled`, `check`, `intermediate`, `first-page`, `previous-page`, `next-page`, `last-page` | `bh-active`, `bh-disabled`, `bh-check`, `bh-indeterminate`, `bh-first-page`, `bh-previous-page`, `bh-next-page`, `bh-last-page` |
| Helper classes in the markup | `bh-flex`, `bh-sticky`, `bh-left-[52px]`, … | Removed; the named classes above carry the same styling |
| Keyboard focus | No visible focus | Outline in the primary color on buttons, dropdowns and checkboxes |
| Input focus ring | Defined, but never shown (a missing Tailwind base layer broke it) | Shown, as originally intended |
| Skeleton shimmer | Started already over the box instead of off to its left (same cause) | Sweeps in from the left; stops when the user prefers reduced motion |
| Compact skin + sticky first column + checkboxes | First column offset 8px too far | Offset follows the compact padding |
