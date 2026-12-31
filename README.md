# NOIR Fresh Juices

The NOIR website and its admin. Next.js and a small SQLite database.

## Run it

```sh
npm install
npm run dev        # http://localhost:3000, admin at /admin
npm run build && npm start
```

The admin password is `ADMIN_PASSWORD` in `.env.local`. Copy `.env.example` when you set up a new machine.

## Put it online

The site needs a database that survives restarts.

- **Your own server:** nothing to add. Orders, reviews and visits are saved in `data/noir.db`. Back that file up.
- **Vercel, or any host without a permanent disk:** create a free Turso database and set `DATABASE_URL` and `DATABASE_AUTH_TOKEN`.

On either, also set `ADMIN_PASSWORD`, `SESSION_SECRET` and `NEXT_PUBLIC_SITE_URL`.

## Change things

| What | Where |
| --- | --- |
| Prices, which blends are on sale, reviews, order status | `/admin` |
| Blend names and descriptions | `src/lib/blends.ts` |
| WhatsApp number and message wording | `src/lib/whatsapp.ts` |
| Page text | `src/components/Site.tsx` |
| Site colours, type and spacing | the top of `src/app/(site)/site.css` |
| Admin colours | `src/theme/noir.ts`, then `npm run theme` |
| Bottles in the line-up | `assets/bottles`, then `node scripts/build-assets.mjs` |
| Starting price for every blend | `DEFAULT_PRICE_NGN` in `src/lib/blends.ts` |

## Photos

`assets/bottles` has the current bottles as supplied (864 x 1152, on white). The script turns the white into transparency and saves the cut-outs in `public/bottles`. They are used everywhere on the site and in the admin.

The bottle stands in the same spot in every photo. That is what keeps the line-up level, so frame any new photo the same way, on the same white background.

`assets/photos` has the earlier photos, on a table. The site no longer shows them. `assets/source` has the same photos at their original size, and the logo is taken from there.

The farm is a painting made for this site, so there are no photo rights to look after. `assets/farm/scene.js` draws it on a canvas in a browser, and its layers are in `public/farm`. The tractor is a separate layer, moved by `site.css`.

The people on the farm, and the fruit they handle, are 3D. `node scripts/build-people.mjs` models them and saves `public/farm/people.bin`; `src/components/farm/people.ts` dresses, places and moves them. They load only when a visitor gets near the farm. `crew.webp` and `driver.webp` are a still of the same people, shown until then, and to visitors who asked for less motion or less data or whose device cannot show 3D. If you change the people, the stills need to be made again to match.

To add a blend: put its photo in `assets/bottles`, named like its `slug` in `src/lib/blends.ts`, add it to that file, then run `node scripts/build-assets.mjs`.

The site keeps images in the browser for a week. If you replace a photo under the same name, returning visitors can see the old one until then.

The earlier 3D version of the site is kept in `archive/3d-version.zip`.

## What is stored

Orders (ref, bottles, occasion and, if the customer shares their wellness profile, their goals), reviews, and anonymous visit counts. Names, delivery areas and health answers go into the customer's WhatsApp message and are never saved by the site.
