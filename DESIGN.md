# Inkdesk design notes

Goal: feel like a calm, native Apple app — clear hierarchy, very little chrome, the document is the hero.

## Theme
- Three modes: **Auto** (follows the device), **Light**, **Dark**. The switch sits in the top bar and is saved as `inkdesk.theme` in localStorage.
- Implementation: tokens on `:root`, dark overrides under `@media (prefers-color-scheme: dark) :root:not([data-theme="light"])` and `:root[data-theme="dark"]`. The switch sets or removes `data-theme` on `<html>`. A tiny script in `<head>` applies the saved choice before paint, so there's no flash.

## Colour tokens
| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#F5F5F7` | `#000000` | Page background |
| `--surface` | `#FFFFFF` | `#1C1C1E` | Cards, panels |
| `--ink` | `#1D1D1F` | `#F5F5F7` | Main text |
| `--muted` | `#6E6E73` | `#A1A1A6` | Secondary text |
| `--accent` | `#0071E3` | `#0A84FF` | Buttons, links, focus |
| `--marker` | `#FFD60A` | `#FFD60A` | Highlight, comments |
| `--danger` | `#E30000` | `#FF453A` | Delete, redact |
| `--ok` | `#248A3D` | `#30D158` | Success |
| `--orb1/2/3` | blue / purple / teal glows | stronger in dark | Moving hero background |

Tool tiles use the iOS system colours (blue, indigo, green, orange, red, teal, yellow, grey).

## Type
System font stack (`-apple-system`, SF Pro, Segoe UI Variable…) with Arabic fallbacks (Geeza Pro, IBM Plex Sans Arabic). Body 17px / 1.47, tight letter-spacing (−0.022em). Hero headline clamp(40px, 7vw, 72px), weight 700, −0.035em.

## Shape & depth
Radius: 10px controls, 18px cards, 22px app icons, 999px pills. Shadows are soft and low; glass panels use `backdrop-filter: saturate(160%) blur(14–20px)`.

## Motion
- Hero background: three blurred colour orbs drifting (26–38s loops), four faint floating "paper sheets", a masked dot grid. The signature in the app icon draws itself on load.
- Everything decorative stops when the visitor has **Reduce motion** turned on, and sheets hide on phones.
- UI transitions: 150–250ms, ease-out.

## Icons
Inline SVG `<symbol>` sprite in `src/app.html` (`#i-sign`, `#i-sun`, `#i-moon`…), 24×24 grid, 1.6px stroke, round caps — in the style of SF Symbols. Use `<svg class="icon"><use href="#i-name"/></svg>`.

## Copy
Short, friendly, concrete. Say what happens to the user's file ("Never uploaded"), not what the tech does.
