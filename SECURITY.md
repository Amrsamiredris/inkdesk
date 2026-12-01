# Security

Inkdesk runs entirely in the browser. PDFs are never uploaded. The only network call is the optional registration to a Google Apps Script web app.

## Report a problem
Please **don't** open a public issue for security problems. Use GitHub's **Security → Report a vulnerability** (private advisory) on this repository. Include steps to reproduce and the browser you used. You'll get a reply within 7 days.

## In scope
- Content-Security-Policy bypasses, XSS from a crafted PDF or file name
- Anything that sends PDF content or personal data off the device
- Redaction that leaves the covered content recoverable
- Abuse of the registration endpoint (`tracking/Code.gs`)

## Out of scope
- Whiteout and Edit text *cover* content by design — the app says so. Use Redact to remove it.
- Issues in forks hosted by other people.
