# Rituals

A digital bullet journal, laid out as a stitched notebook you flip through. Works offline in the browser.

- **The book:** a cover you design, a title page, how it works, the Index, then every page in date order (every page, including the title page, the Index and each day's rituals, can be moved from the Index, and generated pages can be removed and put back). Dated pages can be made for any day, week, month or year, past or future, and moved to another date later. Every page has a + page button to add a new page right before or after it; in the Index, add points sit between rows (always in Arrange, on hover with a mouse), and every add says where the page will land before you commit.: each week's ritual tracker, each day's rituals and your journal pages. Swipe, tap a folded corner or use the arrow keys to turn the page. Two-page spreads on wide landscape screens.

- **Today:** a daily rituals page with morning and evening routines, low-battery days with tiny versions, tasks and a close-the-day check-in.
- **Journal:** an Index of pages made from a library of templates: daily log, weekly spread, monthly calendar and cover, future log, habit tracker, mood month, year in pixels, sleep, water and steps, savings jar, cleaning rota, gratitude, a line a day, brain dump, journal prompts, monthly review, self-care menu, bookshelf, watch list, meal plan, goals, packing, birthdays, wishlist and places to go.
- **Stickers:** two original sets (Ink and Colour). Drag, resize and turn them on any page.
- **Draw:** fineliner, marker, highlighter and eraser on any page, with Apple Pencil pressure. Pencil-only mode lets fingers scroll and turn pages.
- **Colouring:** original colouring pages (mandala, garden, night sky, waves, tiles, patchwork) to fill by tapping, plus a blank doodle page.

- **Settings:** colours, paper, page pattern, ink, handwriting, text size, day or night, and the cover.

Everything is stored in `localStorage` on the device, with daily snapshots and set-aside copies of anything that fails to load. No account, no backend, no tracking. Use Edit → Backup to copy, download or restore a JSON backup.

Files: `index.html` (markup and styles), `app.js` (Today, Week, Why, Edit), `journal.js` (templates and pages), `book.js` (page order, spreads, page turns), `stickers.js` (sticker sets and placement), `draw.js` (pens and ink), `colouring.js` (colouring pages), `look.js` (look and feel, cover, title page), `settings.js` (settings screens, versions), `perfect-freehand.js` (stroke shapes, MIT, see LICENSE-perfect-freehand.txt), `sw.js` (offline).
