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
| Product photos | `assets/photos`, then `node scripts/build-assets.mjs` |

## Photos

`assets/source` has the photos as supplied (about 896 x 1200). `assets/photos` has the same photos enlarged to twice the size, and the site is built from those. If you have larger originals, replace the files in `assets/photos` with them, keeping the same names and framing.

The bottle stands in the same spot in every photo. That is what lets the script join them into one line-up, so frame any new photo the same way.

To add a blend: put its photo in `assets/photos`, add it to `scripts/build-assets.mjs` and `src/lib/blends.ts`, then run `node scripts/build-assets.mjs`.

The earlier 3D version of the site is kept in `archive/3d-version.zip`.

## What is stored

Orders (ref, bottles, occasion and, if the customer shares their wellness profile, their goals), reviews, and anonymous visit counts. Names, delivery areas and health answers go into the customer's WhatsApp message and are never saved by the site.
