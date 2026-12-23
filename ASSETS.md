# Assets & Licences — IndustryResource.in

Every image, icon, and brand asset used in this project is recorded here. We do **not** use stock photos pretending to be real workshops or vendors.

## Brand & UI Assets

| File | Source | Licence | Notes |
|---|---|---|---|
| `public/logo.png` | Existing project owner logo (1024×1024 PNG, 709 KB) | Owner-supplied | Kept untouched as master copy. |
| `public/logo-128.png` | Resized from `public/logo.png` (128×128 PNG, 16 KB) | Owner-supplied | Used for `apple-touch-icon`. |
| `public/logo-96.png` | Resized from `public/logo.png` (96×96 PNG, 10 KB) | Owner-supplied | Used in header and footer (`40px` display size). |
| `public/favicon.svg` | Created in-repo | First-party | Geometric hex/bore mark using `#0E3A66` and `#B4500A`. |
| `public/hero-bg.jpg` | Existing repo asset (1024×576 JPEG, 397 KB) | To confirm by owner | Currently retained for Open Graph preview (`og:image`) only; not rendered on the page to keep the hero fast and solid. |

## Icons

| Set | Source | Licence | Notes |
|---|---|---|---|
| UI & category line icons | [Lucide React](https://lucide.dev/) (`lucide-react`) | ISC Licence | Mapped centrally in `src/components/category-icon.tsx`. Consistent stroke width (`1.75`). No emoji icons. |

## Fonts

| Family | Scripts | Weights | Source / Licence |
|---|---|---|---|
| Anek Latin, Anek Kannada, Anek Devanagari | Latin, Kannada, Devanagari | 500, 600, 700 | Google Fonts (SIL OFL 1.1). Loaded with `display=swap`; Kannada/Devanagari loaded on demand when selected. |
| Noto Sans, Noto Sans Kannada, Noto Sans Devanagari | Latin, Kannada, Devanagari | 400, 500, 600, 700 | Google Fonts (SIL OFL 1.1). Loaded with `display=swap`; Kannada/Devanagari loaded on demand when selected. |

## Listing & Workshop Artwork

- Vendor, machine, material, and classified photos are **user-uploaded only** (stored in Supabase Storage). Real vendor-uploaded photos always override fallback artwork.
- When a vendor has not uploaded a photo yet, `src/lib/category-artwork.ts` displays a **first-party technical SVG trade illustration** matching the vendor's category and listed machines, visibly labelled `"<Trade> illustration"` so it is never mistaken for a photo of that specific workshop.
- **Files:** `public/category-cards/{cnc-machining,lathe-works,welding-fabrication,hydraulic-repair,foundry-casting,sheet-metal,powder-coating,tool-room,steel-cutting,motor-rewinding,spare-parts,gear-cutting,default}.svg` (first-party, MIT/owner-owned, palette `#0E3A66` / `#EBF0F5` / `#B4500A`).
- **Excluded:** `supabase/migrations/20260727190000_vendor_thumbnails.sql` contains Unsplash stock photos assigned to real Belagavi workshops. Do **not** run that migration.

## Shot List for Real Workshop Photography (Owner-Supplied)

If you want real photography for the homepage, About section, or category banners, shoot on a phone (landscape 16:9, daylight, clean framing, no faces without consent):

1. **CNC / VMC Machining:** Operator checking a machined component beside a CNC spindle or coolant bed (horizontal, bright shop lighting).
2. **Lathe Works:** Close-up of turning operation on steel bar with clean chuck framing.
3. **Welding & Fabrication:** Wide shot of finished fabricated steel frame / TIG weld bead (avoid bright arc glare toward lens).
4. **Hydraulic Repair:** Hydraulic cylinder on workbench with pressure gauge / seals neatly laid out.
5. **Sheet Metal / Laser Cutting:** Stacked bent sheets or laser-cut brackets on a clean pallet.
6. **Industrial Hub Exterior:** Street-level sign/entry of Udyambag, Auto Nagar, or Machhe KIADB industrial estate in clear daylight.

Deliver as JPEG/WebP (≥1200px wide). We will compress to WebP/AVIF with fixed dimensions and lazy loading.
