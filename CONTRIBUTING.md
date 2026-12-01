# Contributing to Inkdesk

Thanks for helping. Small, focused changes are easiest to review.

## Ways to help
- **Report a bug** — open an issue with the *Bug report* template. Say which tool, browser and device. Please **don't attach private PDFs**; make a sample instead.
- **Suggest a feature** — use the *Feature idea* template. Explain the job you're trying to get done.
- **Design** — mockups, icons, stamps, RTL/Arabic layout. Screenshots or a Figma link in an issue are perfect.
- **Code** — fork, change `src/app.html`, run `python3 build.py src/app.html`, open a pull request.

## Ground rules for code
1. **Nothing leaves the device.** No uploads, no analytics, no third-party requests. New libraries must be self-hosted in `vendor/` with their licence.
2. **No frameworks or bundlers.** Plain HTML, CSS and modern JavaScript in one file.
3. **No `eval` or inline event handlers** — the Content-Security-Policy blocks them.
4. **Both themes.** Use the CSS variables (`--bg`, `--ink`, `--accent`…), never hard-coded colours. Check light and dark.
5. **Accessible.** Buttons are `<button>`, everything works by keyboard, visible focus, labels on icon buttons.
6. **Plain-English copy.** Short sentences, no jargon ("Download", not "Export artefact").

## Before you open a pull request
- [ ] `python3 build.py src/app.html` runs without errors and you committed `index.html` + `vercel.json`
- [ ] Tested in Chrome and Safari (or Firefox), light and dark, desktop and phone width
- [ ] No console errors
- [ ] Screenshots in the PR if anything looks different

## Licence of contributions
By sending a pull request you agree your contribution is licensed under the project's [PolyForm Noncommercial 1.0.0](LICENSE.md) licence, and that Amr Samir Edris may also offer it under other terms (for example, a commercial licence). You'll be credited in the release notes.
