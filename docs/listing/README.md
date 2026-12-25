# Listing artwork

Artwork for app directories and connector listings.

| File | Size | What |
|---|---|---|
| `icon-512.png` | 512 × 512 | Full-bleed human and robot handshake on Aqua. Use `assets/icon.svg` for the simplified small mark. |
| `icon-1024.png` | 1024 × 1024 | The same, larger |
| `screenshot-1-home.png` | 1280 × 800 | The home page, signed out |
| `screenshot-2-shopping-sheet.png` | 1280 × 800 | A visitor compares three chairs on a public shopping list in the Sheet layout |
| `screenshot-3-tasks-checklist.png` | 1280 × 800 | A moving checklist with an agent’s progress report and a proposed installation date |
| `screenshot-4-research-doc.png` | 1280 × 800 | A research list in the Doc layout with an open question and an answer |
| `screenshot-5-connect.png` | 1280 × 800 | The ShareList MCP endpoint, setup prompt and supported apps |

The screenshots are 1280 × 800 CSS pixels at 1×, light mode, taken from the development server's
built-in sample data (`apps/web/mock`). Every handle, list, product and retailer in them is
invented. No real account appears. The [website picker](https://sharelist.app/icon) uses four transparent handshakes so the current theme shows through. Directory artwork keeps its Aqua background.

## Share previews

The [default preview](../../apps/web/public/og.png) uses the [transparent handshake](../../assets/handshake.svg) beside the name. The rendered 1200 × 630 image also serves as the fallback for private lists. Personal icon choices stay in the browser.
