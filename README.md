# ElevateUs — Service Flyer Library

A browsable library of ElevateUs Contracting & Consulting service flyers, organized by **season**, **service line**, and **residential vs. commercial**. Click any flyer to see it full size, download it, copy a link to it, or leave a comment.

It is a plain static site (HTML, CSS, JS, no build step), so it runs on GitHub Pages as-is.

## Put it online (GitHub Pages)

1. In this repo, go to **Settings → Pages**.
2. Under **Build and deployment**, set Source to **Deploy from a branch**, Branch **main**, folder **/ (root)**, then **Save**.
3. After a minute the site is live at `https://ad002786.github.io/elevateus/`.

## Turn on shared comments

Out of the box, comments are saved in each visitor's own browser, so other people won't see them. To make comments shared and permanent for everyone, connect a free Supabase database (about 5 minutes):

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste in everything from [`supabase/schema.sql`](supabase/schema.sql), and click **Run**.
3. Open **Project Settings → API** and copy the **Project URL** and the **anon public** key.
4. Paste both into [`js/config.js`](js/config.js) and commit.

The sidebar footer switches from "Comments: this browser only" to "Shared comments on". Visitors can read and add comments. To edit or delete comments, use **Table Editor → flyer_comments** in Supabase.

## Add or change a flyer

1. Save a large JPG as `assets/flyers/full/<id>.jpg` (about 1600px) and a small one as `assets/flyers/thumb/<id>.jpg` (about 640px).
2. Add a row to the `flyers` list in [`js/data.js`](js/data.js) with its `id`, `title`, `seasons`, `services`, `markets`, and the bullet `points` printed on the flyer.

The sidebar counts, search, and every category view update on their own.

## Files

| Path | What it is |
|---|---|
| `index.html` | The app shell: sidebar, top bar, flyer viewer |
| `css/app.css` | All styles (brand red / white / blue) |
| `js/data.js` | The flyer catalog and its season, service and market tags |
| `js/app.js` | Navigation, search, grid/list views, the viewer and comments UI |
| `js/comments.js` | Comment storage (Supabase or this browser) |
| `js/config.js` | Supabase URL and key; leave empty for browser-only comments |
| `supabase/schema.sql` | One-time database setup for shared comments |
