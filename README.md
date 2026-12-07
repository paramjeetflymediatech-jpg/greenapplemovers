# Green Apple Movers — Full Website Export for Next.js Migration

Full crawl and asset extraction of `https://greenapplemovers.ca/`.

## Directory Structure

- `pages/` — **83 structured JSON files** (one per route, e.g., `pages/index.json`, `pages/about-us.json`, `pages/piano-moving.json`). Each file contains:
  - `url`, `route`, `slug`, `category` (`core` | `service` | `location` | `blog`), `sitemap` metadata (`lastmod`, `changefreq`, `priority`)
  - `seo`: `title`, `description`, `keywords`, `robots`, `canonical`, `themeColor`, `openGraph`, `twitter`, `otherMeta`, `jsonLd` (parsed JSON-LD schemas)
  - `assets`: `stylesheets`, `scripts`, `icons`, `inlineStyles`, `images` (with `src`, `srcset`, `alt`, `width`, `height`, `loading`, `localPublicUrl`, `localPath`), `videos`, `iframes`
  - `headings`: ordered `h1`–`h6` hierarchy
  - `links`: `internal` and `external` URLs
  - `sections`: top-level `<section>` / `<article>` blocks inside `<main>` with `id`, `className`, `headings`, `text`, and `html`
  - `textContent` & `mainHtml`: full clean text and inner HTML of `<main>`
- `raw-html/` — Exact raw HTML snapshots for all 83 pages mirroring the URL paths.
- `public/` — **120 downloaded static & media files** (~38.32 MB) mirroring the web root (`/assets/images/...`, `/assets/css/...`, `/assets/js/...`, `/favicon.ico`), ready to drop into a Next.js `public/` directory.
- `data/` — Site-wide index & SEO/config data:
  - `all-pages.json` — Master index of all 83 pages with SEO summary, word counts, and schema types
  - `seo-matrix.csv` — Spreadsheet view of every route's SEO metadata (`title`, `description`, `keywords`, `canonical`, `h1`, `ogImage`, `schemaTypes`)
  - `site-config.json` — Shared `<aside>` top-bar, `<header>`, `<footer>` HTML, contact info, analytics IDs (`G-ESDG3HKTQE`, `AW-16923331559`), fonts (`Lora`, `DM Sans`), theme color (`#00a859`), and broken link report
  - `media-manifest.json` — Mapping from every source asset URL to its local file path, public URL, HTTP status, and byte size
  - `robots.txt`, `sitemap.xml`, `llms.txt` — Original crawl/AI discovery files

## Page Breakdown (83 Live Pages)

- **Core (9):** `/`, `/about-us`, `/contact-us`, `/get-a-free-quote`, `/faqs`, `/location`, `/testimonials`, `/license`, `/blog`
- **Services (26 + 2 canonical aliases):** `/house-moving`, `/piano-moving`, `/commercial-moving`, `/office-relocations`, `/storage-services`, `/junk-removal`, etc.
- **Locations (24):** `/movers-in-abbey` through `/movers-in-zenon-park`
- **Blog Posts (22):** Moving guides and relocation articles

## Next.js Migration Notes

1. **Redirects to configure in `next.config`:**
   - `/office-relocation` -> `/office-relocations` (currently returns 404 on the live site)
   - `/business-relocation` -> `/` (live site serves homepage with canonical `https://greenapplemovers.ca/`)
   - `/furniture-delivery` -> `/furniture-transportation` (live site serves `/furniture-transportation/` with canonical `https://greenapplemovers.ca/furniture-transportation/`)
2. **Forms & Spam Protection:**
   - `/contact-us` and `/get-a-free-quote` submit via `POST` and include Cloudflare Turnstile (`https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`). You will need Next.js API Route Handlers (or Server Actions) for form submissions.
3. **Live Server 404 Asset:**
   - `/assets/css/contact.css` returns 404 on the origin server (`https://greenapplemovers.ca/`).
