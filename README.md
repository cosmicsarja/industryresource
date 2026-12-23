<div align="center">
  <img src="public/logo-128.png" alt="IndustryResource Logo" width="84" height="84" />
  <h1>IndustryResource</h1>
  <p><strong>B2B industrial marketplace starting in Belagavi, Karnataka</strong></p>
  <p>
    Find CNC, lathe, welding, fabrication, and hydraulic repair workshops — compare real machine capabilities,
    buy &amp; sell machines and materials, post requirements, and connect directly on WhatsApp.
  </p>

  <p>
    <a href="https://www.industryresource.in"><img src="https://img.shields.io/badge/Live-industryresource.in-0E3A66?style=flat-square" alt="Live site" /></a>
    <img src="https://img.shields.io/badge/React-19-1257A0?style=flat-square&logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/Vite-7-0E3A66?style=flat-square&logo=vite&logoColor=white" alt="Vite 7" />
    <img src="https://img.shields.io/badge/TanStack-Start-0B2440?style=flat-square" alt="TanStack Start" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-0E3A66?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Backend-Supabase-0F7A43?style=flat-square&logo=supabase&logoColor=white" alt="Supabase" />
    <img src="https://img.shields.io/badge/Languages-EN%20%7C%20KN%20%7C%20HI%20%7C%20MR-B4500A?style=flat-square" alt="Languages: EN, KN, HI, MR" />
  </p>

  <p>
    <a href="#-key-features">Features</a> •
    <a href="#-quick-start">Quick Start</a> •
    <a href="#-routes-map">Routes</a> •
    <a href="#-tech-stack">Tech Stack</a> •
    <a href="#-database--scripts">Database &amp; Scripts</a> •
    <a href="#-deployment">Deployment</a>
  </p>
</div>

---

## ✨ Key Features

| Area | What It Does |
| --- | --- |
| **Smart Search & Autocomplete** | Live debounced search across workshops (name, description, **machine capabilities**), categories, industrial zones, machines, materials, and requirements — with keyboard navigation (`↑`/`↓`/`Enter`/`Esc`), `/` shortcut, and recent searches. |
| **Industrial Spec Plates** | Every workshop and machine card renders real database fields (machine type, make/model, capacity, quantity) in a crisp nameplate table instead of marketing fluff. |
| **Hyper-Local Zones** | Dedicated filtering across Belagavi industrial hubs (Udyambag, Auto Nagar, Machhe KIADB, Gokul Road, Khanapur Road, Bogarves, Shahapur). |
| **Direct WhatsApp Connect** | Prefilled WhatsApp links naming the workshop and page context, plus click-to-call on mobile — no middlemen. |
| **Requirement Auto-Matching** | Buyers post job/material needs and Supabase matches active workshops by category, zone, and listed machines with transparent `match_reasons`. |
| **Machines & Materials** | List and browse used/new machines, raw metals, and spares with Razorpay checkout support where enabled. |
| **Deal-Verified Reviews** | Reviews are linked server-side to real enquiries, requirements, or material orders (one per deal), with community reporting and moderation status. |
| **4 Languages (i18n)** | English (`en`), Kannada (`kn` / ಕನ್ನಡ), Hindi (`hi` / हिंदी), and Marathi (`mr` / मराठी) with on-demand script fonts. |
| **Mobile-First Trade UI** | Safe-area sticky bottom navigation, 44px+ tap targets, bottom-sheet filters, stacked mobile tables, and no glassmorphism/bloat. |

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** `>= 20` (tested on Node 23)
- **npm** `>= 10` (or **bun**)
- A **Supabase** project (Auth, Postgres, Storage)

### 1. Clone & install
```bash
git clone https://github.com/cosmicsarja/industryresource.git
cd industryresource
npm install
```

> **Note:** `@tanstack/react-start` (`1.168.61`), `@tanstack/react-router` (`1.170.42`), and `@tanstack/router-plugin` (`1.168.43`) are intentionally pinned to match **Vite 7**. Do not upgrade `@tanstack/react-start` to `1.169+` without also upgrading to Vite 8.

### 2. Configure environment variables
Create or update `.env` at the project root:

```env
VITE_SUPABASE_URL=https://<your-project>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<your-supabase-publishable-key>

# Optional integrations
VITE_RAZORPAY_KEY_ID=<your-razorpay-key-id>
VITE_ADSENSE_CLIENT_ID=<your-adsense-client-id>
```

### 3. Run locally
```bash
npm run dev
```
Open **`http://localhost:8080/`** in your browser.

### 4. Typecheck, build & preview
```bash
npx tsc --noEmit    # Typecheck
npm run build       # Production SSR build (.vercel/output/)
npm run preview     # Preview production build locally
npm run lint        # ESLint check
npm run format      # Prettier format
```

---

## 🗺 Routes Map

<details>
<summary><strong>Public marketplace routes</strong> (click to expand)</summary>

| Route | Description |
| --- | --- |
| `/` | Compact search hero with scope tabs, categories with real counts, workshops, open requirements, machines/materials, Belagavi hubs, and supplier plans |
| `/browse` | Server-paginated workshop directory with URL-synced filters (`q`, `category`, `machine`, `city`, `zone`, `plan`, `verified`, `sort`, `view`, `page`) |
| `/vendor/$slug` | Full workshop profile: photo gallery + lightbox, spec plate, business details, working hours, map, reviews + reporting, sticky contact bar, similar workshops, `LocalBusiness` JSON-LD |
| `/machines` | Industrial machines marketplace with URL-synced filters & grid/list toggle |
| `/machines/$slug` | Machine detail page with specification plate, seller card, enquiry, related items, and `Product` JSON-LD |
| `/materials` | Industrial materials & spares marketplace with stock filter |
| `/materials/$slug` | Material detail page with Razorpay checkout support & enquiry flow |
| `/listings` | Industrial classifieds board *(gated behind `ENABLE_CLASSIFIEDS_TABLE` until migration is applied)* |
| `/requirements` | Open buyer job/material requests (table on desktop, stacked rows on mobile) |
| `/register-vendor` | Multi-step vendor onboarding with client-side WebP compression & local draft persistence |
| `/auth` · `/auth/reset-password` | Authentication & password recovery (`noindex,nofollow`) |
| `/privacy` · `/terms` · `/refund-policy` | Placeholder legal policy pages for owner review |

</details>

<details>
<summary><strong>Authenticated routes</strong> (click to expand)</summary>

| Route | Description |
| --- | --- |
| `/dashboard` | Vendor dashboard: profile completeness, plan/verification status, listings, enquiries, orders, photos, and matched leads with match reasons |
| `/customer-dashboard` | Buyer dashboard: saved items, material orders, machine orders, and sent enquiries |
| `/post-requirement` | Multi-step requirement submission form with local draft persistence |
| `/machines/new` · `/materials/new` · `/listings/new` | Listing creation forms with client-side image compression |
| `/orders/$id` · `/orders/machine/$id` | Order detail and status tracking |
| `/admin` | Role-gated moderation dashboard (`hasRole("admin")`) to approve, verify, feature, or deactivate workshops |

</details>

---

## 🛠 Tech Stack

- **Core:** React 19, TypeScript, Vite 7
- **Routing & SSR:** TanStack Router, TanStack Start, TanStack Query, Nitro (`vercel` preset)
- **Styling & UI:** Tailwind CSS v4, Radix UI / shadcn primitives, Lucide Icons
- **Typography:** Anek (Latin, Kannada, Devanagari) + Noto Sans (Latin, Kannada, Devanagari)
- **Backend:** Supabase (Postgres, RLS, Auth, Storage, RPC functions)
- **Forms & Validation:** React Hook Form + Zod
- **Payments:** Razorpay (material checkout where enabled)

<details>
<summary><strong>Design system tokens</strong> (click to expand)</summary>

Solid, high-contrast trade-tool aesthetic defined in [`src/styles.css`](src/styles.css):

| Token | Value | Usage |
| --- | --- | --- |
| `--primary` | `#0E3A66` | Header, primary buttons, headings |
| `--footer` | `#0B2440` | Footer background (`#C5D1DE` text) |
| `--action` | `#B4500A` | "Post requirement" and "Get quote" actions only |
| `--whatsapp` | `#0F7A43` | WhatsApp buttons only |
| `--link` | `#1257A0` | Text links |
| `--page` / `--surface` | `#F3F5F7` / `#FFFFFF` | Page and solid card surfaces |
| `--ink` / `--muted-text` | `#16202B` / `#52606D` | Primary and secondary copy |
| `--success` | `#17663A` on `#E6F4EC` | Verified badge (strictly tied to `is_verified === true`) |
| `--premium` | `#7A4B00` on `#FFF1D6` | Featured / Premium badge |
| `--danger` | `#B42318` | Errors and destructive actions |

Zero `backdrop-filter` blur, zero background gradients, zero glowing blobs.

</details>

---

## 🗄 Database & Scripts

<details>
<summary><strong>Project structure</strong> (click to expand)</summary>

```text
industryresource/
├── docs/
│   └── ssr-and-performance.md        # Build/SSR architecture notes
├── public/
│   ├── category-cards/               # 13 lightweight SVG trade illustrations (~1–2 KB each)
│   ├── favicon.svg / logo-96.png / logo-128.png
│   ├── robots.txt
│   └── sitemap.xml                   # Generated from live public routes
├── scripts/
│   ├── generate-sitemap.mjs          # Regenerates public/sitemap.xml from Supabase
│   ├── phase7_marketplace_features.sql  # Capability RPC, match_reasons, review verification & reporting
│   ├── seed_belagavi_vendors.sql     # Verified Belagavi workshop seed SQL
│   ├── vendor_photos_storage.sql     # Storage bucket & RLS setup
│   └── create_storage_buckets.sql    # Storage bucket helper
├── src/
│   ├── components/                   # Reusable UI, SmartSearchInput, SpecPlate, cards, filters
│   ├── integrations/supabase/        # Client, generated types, and client-compat.ts overrides
│   ├── lib/                          # i18n, matching helpers, category artwork, form utils
│   ├── routes/                       # File-based TanStack Router pages
│   └── styles.css                    # Design tokens and global rules
├── AGENTS.md                         # Repo conventions (keep additive types in client-compat.ts)
├── ASSETS.md                         # Logo, icon, and SVG illustration inventory
└── vite.config.ts                    # Vite + TanStack Start + Nitro (Vercel) config
```

</details>

### Useful scripts
```bash
# Regenerate public/sitemap.xml from active Supabase vendors & categories
node scripts/generate-sitemap.mjs
```

> **Type convention ([AGENTS.md](AGENTS.md)):** Do not hand-edit `src/integrations/supabase/types.ts`. Put additive types for newly migrated tables, columns, or RPCs in `src/integrations/supabase/client-compat.ts` while generated types lag.

> **Verification integrity:** The **Verified** badge is only displayed when `vendors.is_verified === true` in Supabase. Paying for a Premium plan never automatically verifies a workshop.

---

## ▲ Deployment

This project builds directly to **Vercel** via Nitro (`preset: "vercel"` in [`vite.config.ts`](vite.config.ts)).

1. Push to `main` on GitHub.
2. Ensure Vercel environment variables are configured (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and optional keys).
3. Vercel runs:
   - **Install:** `npm install`
   - **Build:** `npm run build` → outputs `.vercel/output/nitro.json`

---

## 🌍 Languages

Translation strings live in [`src/lib/i18n.tsx`](src/lib/i18n.tsx):

- **English** (`en`)
- **ಕನ್ನಡ / Kannada** (`kn`)
- **हिंदी / Hindi** (`hi`)
- **मराठी / Marathi** (`mr`)

Kannada and Devanagari font families load on demand with `font-display: swap`.

---

## 🤝 Contributing

1. Fork the repository or create a feature branch.
2. Follow the design system tokens in [`src/styles.css`](src/styles.css) and the Supabase typing rule in [`AGENTS.md`](AGENTS.md).
3. Verify `npx tsc --noEmit` and `npm run build` pass before opening a pull request.
4. Open an issue or PR at [github.com/cosmicsarja/industryresource/issues](https://github.com/cosmicsarja/industryresource/issues).

<div align="center">
  <br />
  <sub>Built for industrial buyers and workshops across Belagavi, Karnataka · <a href="https://www.industryresource.in">industryresource.in</a></sub>
</div>
