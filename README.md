<p align="center">
  <img src="docs/screens/home-light.png#gh-light-mode-only" alt="Inkdesk home page" width="900">
  <img src="docs/screens/home-dark.png#gh-dark-mode-only" alt="Inkdesk home page" width="900">
</p>

<h1 align="center">Inkdesk</h1>
<p align="center"><b>Edit any PDF. Right in your browser.</b><br>
Free, no watermark, no upload — your files never leave your device.</p>

<p align="center">
  <a href="https://inkdesk-iota.vercel.app"><b>Open Inkdesk →</b></a> ·
  <a href="https://amrsamiredris.github.io/inkdesk/">Backup mirror</a> ·
  <a href="#fork-it-and-build-on-it">Fork it</a> ·
  <a href="LICENSE.md">Licence</a>
</p>

<p align="center">
  <img alt="Licence: PolyForm Noncommercial" src="https://img.shields.io/badge/licence-PolyForm%20Noncommercial-0A84FF">
  <img alt="No upload" src="https://img.shields.io/badge/files-never%20uploaded-30D158">
  <img alt="No cookies" src="https://img.shields.io/badge/cookies-none-8E8E93">
  <img alt="No build tools" src="https://img.shields.io/badge/framework-none,%20one%20HTML%20file-AF52DE">
</p>

---

I deal with PDFs all day — contracts, supplier quotes, run sheets, forms. Every "free" PDF site wanted an upload, an account, a subscription or a watermark. So I built the one I wanted and I'm giving it away.

**— Amr Samir Edris**

## What it does

| Edit | Pages | Optimise & secure | Convert |
|---|---|---|---|
| Edit existing text | Merge | Compress | PDF → JPG / PNG |
| Add text, images, shapes | Split | Redact (really removes content) | Images → PDF |
| Sign (draw, type, upload) | Organise, rotate, delete | Remove info (metadata) | Word, Excel, PowerPoint → PDF |
| Comment, highlight, draw | Extract pages | Watermark | PDF → text |
| Stamps, whiteout, fill forms | Page numbers | Flatten forms | Translate (opens Google Translate) |

Keyboard shortcuts like Acrobat (press <kbd>?</kbd> in the editor), find with <kbd>Ctrl</kbd>+<kbd>F</kbd>, light and dark mode that follows your device (or pick one).

<p align="center"><img src="docs/screens/editor-light.png" alt="Inkdesk editor with a signed contract" width="900"></p>

## Privacy, in one table

| Thing | What happens |
|---|---|
| Your PDFs | Opened and processed **only in your browser's memory**. Never uploaded, never stored. |
| Cookies | **None.** |
| Ads, analytics, trackers | **None.** All libraries and fonts are self-hosted, so no third-party requests. |
| Registration | Name + email, once. Saved in a private Google Sheet owned by the site owner, plus **one** welcome email. Reply DELETE to remove it. |
| Visit count | +1 per session for registered visitors. Turn it off in **Privacy settings** (footer). Respects Global Privacy Control. |
| Signatures | Saved on your device only, if you want. Can be switched off and cleared. |

Full text: [Privacy](privacy.html) · [Terms](terms.html) · [Licences](licenses.html)

## Fork it and build on it

You're welcome to copy Inkdesk, change it and share it — as long as it's **not for sale** and you **credit me**.

**In plain words (no Git experience needed):**

1. **Fork** = make your own copy. Click **Fork** at the top right of this page. You now have `your-name/inkdesk`.
2. **Host it free.** In your copy: *Settings → Pages → Branch: main → Save*. In a minute it's live at `https://your-name.github.io/inkdesk/`. (Or import the repo on [Vercel](https://vercel.com/new) — it reads `vercel.json` automatically.)
3. **Change things.** The whole app is one file: `src/app.html`. Edit it, then run `python3 build.py src/app.html` to regenerate `index.html`.
4. **Turn off or replace the registration.** In `build.py`, set `TRACK_URL = ""` to remove the welcome screen, or follow [`tracking/README.md`](tracking/README.md) to collect sign-ups in *your own* Google Sheet. (My sheet only accepts my sites, so a fork can't write into it.)
5. **Keep the credit.** Keep `LICENSE.md` and `NOTICE`, and show *"Based on Inkdesk by Amr Samir Edris"* with a link back here.

**Want to send me an improvement?** Change it in your fork, then click **Contribute → Open pull request**. See [CONTRIBUTING.md](CONTRIBUTING.md).

### What you can and can't do

| ✅ Allowed | ❌ Needs my written permission |
|---|---|
| Use Inkdesk for free — personally or at work | Selling Inkdesk or a copy of it |
| Fork, change, and share your version for free | Putting it inside a paid product, app or SaaS |
| Use it in teaching, research, charities, non-profits | Charging for access, or running ads on a copy |
| Learn from the code and reuse ideas | Removing the credit or the licence |

Licence: [PolyForm Noncommercial 1.0.0](LICENSE.md). This is **source-available**, not "open source" in the OSI sense, because commercial use is excluded. For a commercial licence, open an issue or contact me via [LinkedIn](https://www.linkedin.com/in/amrsamiredris).

## For developers

No framework, no bundler, no server. One HTML file plus self-hosted libraries.

```
src/app.html        ← the whole app (HTML + CSS + JS, uses CDN URLs while editing)
build.py            ← makes index.html: swaps CDN → vendor/, adds CSP hashes, writes vercel.json
index.html          ← the built site (what Vercel / GitHub Pages serve)
vendor/             ← pdf.js, pdf-lib, JSZip, qpdf-wasm, LibreOffice WASM, fonts (+ their licences)
privacy.html terms.html licenses.html legal.css
tracking/Code.gs    ← Google Apps Script: registrations → Google Sheet + welcome email
docs/screens/       ← screenshots used here
```

| Piece | Library |
|---|---|
| Render pages, find text | [pdf.js](https://github.com/mozilla/pdf.js) 4.10 |
| Write / modify PDFs | [pdf-lib](https://github.com/Hopding/pdf-lib) 1.17 |
| Compress / repair | [qpdf-wasm](https://github.com/neslinesli93/qpdf-wasm) |
| Office → PDF | [LibreOffice WASM](https://github.com/bentopdf/libreoffice-wasm) (needs cross-origin isolation; headers are in `vercel.json`) |
| Zip downloads | [JSZip](https://github.com/Stuk/jszip) |

**Run locally:** `python3 -m http.server 8080` in the repo folder, then open `http://localhost:8080`. (Office → PDF needs the COOP/COEP headers from `vercel.json`, so test that one on Vercel.)

**Rebuild:** `python3 build.py src/app.html` — only rebuilds `index.html` and `vercel.json`. To refresh `vendor/`, pass `node_modules` too: `python3 build.py src/app.html path/to/node_modules`.

**Security:** strict Content-Security-Policy with SHA-256 hashes for inline scripts, no `eval`, `frame-ancestors 'none'`, COOP/COEP. Found a problem? See [SECURITY.md](SECURITY.md).

## For designers

The look is Apple-inspired: system fonts, soft greys, one blue accent, rounded cards, frosted glass. Everything is a CSS variable at the top of `src/app.html`, so a re-skin is mostly colours. Details in [DESIGN.md](DESIGN.md).

| Token | Light | Dark |
|---|---|---|
| `--bg` | `#F5F5F7` | `#000000` |
| `--ink` | `#1D1D1F` | `#F5F5F7` |
| `--muted` | `#6E6E73` | `#A1A1A6` |
| `--accent` | `#0071E3` | `#0A84FF` |
| `--marker` | `#FFD60A` | `#FFD60A` |

Ideas we'd love help with: an Arabic/RTL interface, a mobile toolbar, new stamp designs, better empty states, an app icon set.

## Known limits

- Edited text and whiteout **cover** the original. Use **Redact** to really remove content.
- Edited lines use standard PDF fonts (Helvetica, Times, Courier). Arabic text you add is saved as an image.
- Password-protected PDFs aren't supported yet. No OCR, no certificate (digital-ID) signatures.

## Credit

Made by **[Amr Samir Edris](https://www.linkedin.com/in/amrsamiredris)** in Abu Dhabi. Built on the shoulders of pdf.js, pdf-lib, qpdf, LibreOffice and JSZip — thank you.

If Inkdesk saves you time, ⭐ star the repo and tell a friend who's drowning in PDFs.
