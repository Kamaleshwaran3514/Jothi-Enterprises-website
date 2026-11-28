# Jothi Enterprises — brand guide

## Identity

- **Name (always):** Jothi Enterprises. Never "HerbalKart" or any other public-facing name.
- **Category:** herbal and natural products.
- **Market:** India first.
- **Positioning:** a trustworthy, established, premium herbal business — clean and modern, never a
  dated template.

## Assets

| File | Use |
|---|---|
| `logo.svg` | Full horizontal lockup for headers, invoices, email headers, documents. |
| `logo-mark.svg` | Square mark for app icons, avatars, favicons, social profiles. |
| `favicon.svg` | Browser tab icon. |
| `products/*.svg` | Lightweight, original product artwork for Phase 1 catalogue placeholders. |

Both Angular apps mount this folder at `/brand` via `angular.json` assets, so updates here flow to
every consumer. Mobile (Phase 6) should copy or build from the same source.

## Palette

| Role | Hex |
|---|---|
| Forest green (primary) | `#174D35` |
| Herbal green (secondary) | `#5B8C56` |
| Cream (surface) | `#F2EBDD` |
| Gold (accent) | `#D9A441` |
| White | `#FFFFFF` |

Supporting neutrals: ink `#14231C`, muted `#5F6E65`, line `#DFE6DF`, surface `#FBFAF6`.
Contrast: body text uses ink/forest on cream/white; gold is an accent, not body text colour.

## Typography

- Headings: **Poppins** (600 weight for hero/H1, 500 for H2/H3).
- Body: **Inter** (400 regular, 500/600 for UI controls).
- Fallbacks are declared in `shared/design-tokens/tokens.scss`.

## Logo concept

A circular seal in forest green with a thin gold ring: two leaves (herbal green) rising from a
gold centre (the "jothi" / light), with a small cream leaf for growth. The full lockup places the
business name in Poppins beside the seal with the tagline **HERBAL & NATURAL**.

## Usage rules

- Keep clear space around the mark equal to the mark's radius.
- Minimum digital size: 28 px for the mark, 140 px wide for the full lockup.
- Do not recolour outside the palette, stretch, rotate or add effects to the mark.
- On dark backgrounds use the cream wordmark variant (added in Phase 2 if needed) or the mark alone.
