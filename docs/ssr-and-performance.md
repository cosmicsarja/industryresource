# SSR, Build & Performance Proposal (Phase 6)

> Awaiting your approval before changing build config or adding route SSR loaders.

## 1. SSR for Public Pages (TanStack Start Loaders)

Currently, public pages render a loading shell during SSR and fetch data client-side via React Query (`useQuery`). Crawlers and slow Android devices wait for JS hydration before seeing vendor names, categories, or spec plates.

**Proposed approach (no Supabase schema or RLS changes):**
1. Add a read-only public server helper `src/lib/public-queries.ts` using the existing anon/publishable client (`VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY`, falling back to `process.env.SUPABASE_URL` / `process.env.SUPABASE_PUBLISHABLE_KEY`, which `src/integrations/supabase/client.ts` already handles).
2. Add TanStack Router `loader` functions on:
   - `/` (categories, category/zone counts, first 6 workshops, open requirements)
   - `/browse` (respecting URL search params `q`, `category`, `zone`, `page`, `sort`)
   - `/vendor/$slug` (full vendor profile, photos, reviews, similar vendors — feeds exact dynamic `<title>`, `description`, `og:image`, and `LocalBusiness` JSON-LD at SSR time!)
   - `/machines`, `/machines/$slug`, `/materials`, `/materials/$slug`
3. Seed React Query cache from `loaderData` (`initialData` or `queryClient.ensureQueryData`) so client navigation stays instant with zero duplicate fetches.
4. Keep `/_authenticated/*` routes `ssr: false`.

## 2. Production Build Fix (`vite build`)

Currently `npm run build` fails with:
`Could not resolve entry module "index.html"`

Root cause (verified in Phase 0/1):
- `package.json` specifies `"@lovable.dev/vite-tanstack-config": "2.27.1"` (built with Vite 8 conventions).
- `package-lock.json` still pins `2.5.3` with `vite@7.3.5` and `@tanstack/react-start@1.168.26`.

**Options (awaiting your choice):**
- **A (lowest risk):** Pin `@lovable.dev/vite-tanstack-config` back to `2.5.3` to match `package-lock.json`.
- **B:** Upgrade `vite` to `8.x` and `@tanstack/react-start` to `1.170.x` to match `2.27.1`.

## 3. Sitemap Refresh

After adding or updating vendors (e.g. after running `scripts/seed_belagavi_vendors.sql`), regenerate the real sitemap:
```bash
node scripts/generate-sitemap.mjs
```

## 4. Responsive & Lighthouse Verification Checklist

Once Chrome remote debugging is enabled (`chrome://inspect/#remote-debugging`), verify:
- Viewports: `360px`, `390px`, `768px`, `1024px`, `1280px`, `1440px`
- Zero horizontal scroll (`scrollWidth <= innerWidth`)
- Kannada glyph rendering (switch language to `ಕನ್ನಡ` — verify no clipped ascenders/descenders)
- Sticky mobile WhatsApp + Call bar does not overlap bottom nav or footer links
- Lighthouse mobile scores (Performance, Accessibility, Best Practices, SEO) against a production build
