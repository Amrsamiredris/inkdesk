# Registrations without a database

Sign-ups go to a **Google Sheet** through a tiny **Google Apps Script** web app (`Code.gs`). Free, nothing to keep running, and the sheet can be downloaded as Excel any time (*File → Download → .xlsx*).

Think of it like a guest book at a venue entrance: the website hands the card (name + email) to a Google helper, the helper writes it in your book (the sheet) and sends the guest one thank-you note (welcome email).

## Columns
Email · Name · First visit · Last visit · Visits · Device · Came from · Site · Consent · Welcome email

## Set up your own (forks) — 10 minutes
1. Go to [script.google.com](https://script.google.com) → **New project**. Paste all of `Code.gs`.
2. At the top, change `SITE_URL` and `ALLOWED_SITES` to your own site address(es).
3. Pick the `setup` function in the toolbar and click **Run**. Approve the permissions (it needs Sheets and "send email as you"). A sheet called *Inkdesk visitors* appears in your Drive.
4. **Deploy → New deployment → Web app.** *Execute as:* Me. *Who has access:* Anyone. Copy the URL ending in `/exec`.
5. In `build.py`, paste it into `TRACK_URL` and put your site addresses in `SITES`. Run `python3 build.py src/app.html`.
6. Updating the script later: **Deploy → Manage deployments → ✏️ → Version: New version → Deploy** (keeps the same URL).

Don't want registrations at all? Set `TRACK_URL = ""` in `build.py` — the welcome screen disappears.

## Built-in protection
| Guard | What it stops |
|---|---|
| Allowed sites | Other sites (and forks) posting into your sheet |
| Hidden "Website" field (honeypot) | Simple bots |
| Minimum fill time 1.5s | Scripted form fills |
| Max 40 new sign-ups per hour | Floods |
| Daily email quota check (keeps 10 back) | Running out of Gmail sending quota (~100/day on a free account) |
| One welcome email per address | Spamming people |

## Privacy duties (you are the data controller for your copy)
- Keep your privacy page accurate: what you store, why, how long, how to delete.
- Delete a row when someone replies DELETE.
- Don't use the list for marketing unless people opted in to that separately.
