/**
 * Inkdesk registrations — Google Apps Script web app (no database server needed).
 *
 * Deploy: Extensions > Apps Script (or script.google.com) > paste this file > Run `setup` once >
 *         Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone.
 *
 * What it does
 *  - Each new registration becomes a row in the "Inkdesk visitors" Google Sheet
 *    (File > Download > Microsoft Excel gives you an .xlsx copy at any time).
 *  - The new user gets ONE welcome email. The owner gets a short alert.
 *  - Return visits update "Last visit" and "Visits".
 *  - Abuse guards: allowed sites only, hidden honeypot field, minimum fill time,
 *    hourly cap, and Gmail's daily quota is checked before sending anything.
 */
const SHEET_NAME = 'Visitors';
const HEADERS = ['Email', 'Name', 'First visit', 'Last visit', 'Visits', 'Device', 'Came from', 'Site', 'Consent', 'Welcome email'];
const SITE_URL = 'https://inkdeskpdf.vercel.app';
const ALLOWED_SITES = ['https://inkdeskpdf.vercel.app', 'https://inkdesk-iota.vercel.app', 'https://amrsamiredris.github.io'];
const MAX_NEW_PER_HOUR = 40;      // registrations accepted per hour before welcome emails pause
const KEEP_QUOTA_FOR_OWNER = 10;  // emails always kept back for owner alerts

// Sender: welcome emails go out "from" this address. It must be listed under
// Gmail > Settings > Accounts > "Send mail as" in the Google account that runs this script.
// If it isn't, the email still goes out from the account's own address (nothing breaks).
const FROM_ADDRESS = 'inkdesk@amrsamir.me';
const FROM_NAME = 'Inkdesk';
// Who gets a "new user" alert (any number of addresses).
const NOTIFY = ['amrsamiredris@gmail.com', 'me.amrsamir@gmail.com'];
const ASSETS = SITE_URL + '/email/';   // icons and product image used in the email
// Optional: the ID of an existing sign-up sheet to keep using (from its URL). Leave '' to create a new one.
const EXISTING_SHEET_ID = '';

function getSheet_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('SHEET_ID') || EXISTING_SHEET_ID;
  let ss = null;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create('Inkdesk visitors');
    props.setProperty('SHEET_ID', ss.getId());
    ss.getSheets()[0].setName(SHEET_NAME);
  }
  const sh = ss.getSheetByName(SHEET_NAME) || ss.getSheets()[0];
  // Add any missing header columns (keeps existing data in place).
  const have = sh.getLastColumn() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0] : [];
  if (have.join('|') !== HEADERS.join('|')) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.setColumnWidth(1, 240); sh.setColumnWidth(2, 160); sh.setColumnWidth(6, 220); sh.setColumnWidth(10, 200);
  }
  return sh;
}

/** Run once from the editor: creates or upgrades the sheet and asks for permission. */
function setup() {
  const sh = getSheet_();
  Logger.log('Visitor sheet: ' + sh.getParent().getUrl());
  Logger.log('Emails left today: ' + MailApp.getRemainingDailyQuota());
  Logger.log('Send-as addresses on this account: ' + (GmailApp.getAliases().join(', ') || 'none') +
             ' — welcome emails will come from ' + (fromOptions_().from || Session.getEffectiveUser().getEmail()));
}

// Stops a visitor's text from being treated as a spreadsheet formula.
function clean_(v, max) {
  let s = String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}
function esc_(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function hourCount_() {
  const props = PropertiesService.getScriptProperties();
  const key = 'H_' + Utilities.formatDate(new Date(), 'UTC', 'yyyyMMddHH');
  const n = Number(props.getProperty(key) || 0) + 1;
  props.setProperty(key, String(n));
  return n;
}

// The welcome email. Built with tables and inline styles so it looks the same in Gmail, Outlook and Apple Mail.
const FEATURES = [
  ['edit', 'Edit text', 'Fix a typo or change a date right on the page.'],
  ['sign', 'Sign', 'Draw, type or upload your signature.'],
  ['comment', 'Comment & highlight', 'Leave notes that open in any PDF app.'],
  ['merge', 'Merge & split', 'Join files or pull out the pages you need.'],
  ['compress', 'Compress', 'Shrink big files so they fit in an email.'],
  ['office', 'Word to PDF', 'Word, Excel and PowerPoint, straight to PDF.'],
  ['lock', 'Protect', 'Add or remove a password in one click.'],
  ['redact', 'Redact', 'Remove private details for good.']
];
function welcomeHtml_(first) {
  const F = 'font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;';
  const cell = f => '<td class="col" width="50%" valign="top" style="padding:0 8px 22px">' +
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>' +
    '<td valign="top" width="44" style="padding-right:12px"><img src="' + ASSETS + f[0] + '.png" width="44" height="44" alt="" style="display:block;border:0"></td>' +
    '<td valign="top" style="' + F + 'font-size:15px;line-height:1.4;color:#1d1d1f"><b>' + f[1] + '</b><br>' +
    '<span style="font-size:14px;color:#6e6e73">' + f[2] + '</span></td></tr></table></td>';
  let rows = '';
  for (let i = 0; i < FEATURES.length; i += 2) rows += '<tr>' + cell(FEATURES[i]) + cell(FEATURES[i + 1]) + '</tr>';
  const pill = t => '<td style="padding:0 4px"><span style="' + F + 'display:inline-block;font-size:13px;font-weight:600;color:#1d1d1f;background:#ffffff;border:1px solid #e5e5ea;border-radius:999px;padding:7px 12px;white-space:nowrap">' + t + '</span></td>';
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>Welcome to Inkdesk</title>' +
    '<style>@media (max-width:520px){.col{display:block!important;width:100%!important;padding:0 0 18px!important}.card{padding:30px 20px 8px!important}h1{font-size:28px!important}}</style></head>' +
    '<body style="margin:0;padding:0;background:#f5f5f7">' +
    '<div style="display:none;max-height:0;overflow:hidden;opacity:0">Your free PDF desk is ready. Here is everything it can do.</div>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f5f5f7"><tr><td align="center" style="padding:28px 12px">' +
    '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px">' +
    // header
    '<tr><td align="center" style="padding:6px 0 22px"><img src="' + ASSETS + 'logo.png" width="56" height="56" alt="Inkdesk" style="display:block;border:0"></td></tr>' +
    // card
    '<tr><td class="card" style="background:#ffffff;border-radius:22px;padding:40px 32px 14px">' +
    '<h1 style="' + F + 'margin:0;font-size:32px;line-height:1.12;letter-spacing:-0.8px;color:#1d1d1f;text-align:center">Welcome, ' + esc_(first) + '.</h1>' +
    '<p style="' + F + 'margin:14px auto 0;max-width:440px;font-size:17px;line-height:1.5;color:#424245;text-align:center">Inkdesk is your free PDF desk. It works right in your browser, so your files <b style="color:#1d1d1f">never leave your device</b>.</p>' +
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:26px auto 30px"><tr><td style="border-radius:999px;background:#0071e3">' +
    '<a href="' + SITE_URL + '" style="' + F + 'display:inline-block;padding:14px 30px;font-size:17px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:999px">Open Inkdesk</a></td></tr></table>' +
    '<img src="' + ASSETS + 'product.png" width="536" alt="A contract open in Inkdesk with a signature, a comment and an Approved stamp" style="display:block;width:100%;max-width:536px;height:auto;border:0;margin:0 auto">' +
    '<h2 style="' + F + 'margin:36px 0 22px;font-size:22px;letter-spacing:-0.4px;color:#1d1d1f;text-align:center">What you can do</h2>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">' + rows + '</table>' +
    '</td></tr>' +
    // promise strip
    '<tr><td align="center" style="padding:22px 0 6px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>' +
    pill('Free forever') + pill('No upload') + pill('No watermark') + '</tr></table></td></tr>' +
    // tip card
    '<tr><td style="padding:14px 0 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="background:#ffffff;border-radius:18px;padding:20px 24px;' + F + 'font-size:15px;line-height:1.5;color:#424245">' +
    '<b style="color:#1d1d1f">Two quick tips</b><br>Drop a PDF anywhere on the page to open it. In the editor, press <b style="color:#1d1d1f">?</b> to see every keyboard shortcut.</td></tr></table></td></tr>' +
    // signature + footer
    '<tr><td style="padding:26px 8px 0;' + F + 'font-size:15px;line-height:1.5;color:#424245">I built Inkdesk because I work with PDFs all day. If you have an idea for it, just reply. I read every email.<br><br>' +
    '<b style="color:#1d1d1f">Amr Samir Edris</b><br><a href="https://github.com/Amrsamiredris/inkdesk" style="color:#0071e3;text-decoration:none">Inkdesk on GitHub</a></td></tr>' +
    '<tr><td style="padding:28px 8px 10px;' + F + 'font-size:12px;line-height:1.5;color:#86868b">This is the only email you will get from Inkdesk. You received it because you registered at ' + SITE_URL.replace('https://', '') + '. ' +
    'To have your name and email deleted, reply with the word DELETE. <a href="' + SITE_URL + '/privacy.html" style="color:#86868b">Privacy Policy</a></td></tr>' +
    '</table></td></tr></table></body></html>';
}

function welcomeText_(first) {
  return 'Welcome, ' + first + '.\n\nInkdesk is your free PDF desk. It works right in your browser, so your files never leave your device.\n\n' +
    'Open Inkdesk: ' + SITE_URL + '\n\nWhat you can do:\n' + FEATURES.map(f => '- ' + f[1] + ': ' + f[2]).join('\n') +
    '\n\nIf you have an idea for Inkdesk, just reply.\nAmr Samir Edris\n\n' +
    'This is the only email you will get from Inkdesk. Reply DELETE to have your details removed. Privacy: ' + SITE_URL + '/privacy.html';
}

// Uses the professional address if this Google account is allowed to send as it.
function fromOptions_() {
  let ok = false;
  try { ok = GmailApp.getAliases().map(a => a.toLowerCase()).indexOf(FROM_ADDRESS) >= 0; } catch (e) {}
  return ok ? { from: FROM_ADDRESS, replyTo: FROM_ADDRESS, name: FROM_NAME } : { name: FROM_NAME };
}

function alertHtml_(name, email, welcome, d, sheetUrl, total) {
  const F = 'font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;';
  const row = (k, v) => '<tr><td style="' + F + 'padding:6px 0;font-size:13px;color:#86868b;width:110px">' + k + '</td><td style="' + F + 'padding:6px 0;font-size:14px;color:#1d1d1f">' + esc_(v) + '</td></tr>';
  return '<div style="background:#f5f5f7;padding:20px"><div style="max-width:480px;margin:0 auto;background:#fff;border-radius:16px;padding:22px 24px">' +
    '<div style="' + F + 'font-size:13px;color:#0071e3;font-weight:600">New Inkdesk user · #' + total + '</div>' +
    '<div style="' + F + 'font-size:22px;font-weight:700;color:#1d1d1f;margin:6px 0 12px">' + esc_(name || email) + '</div>' +
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">' + row('Email', email) + row('Welcome email', welcome) +
    row('Device', clean_(d.ua, 120)) + row('Came from', clean_(d.ref, 120) || 'direct link') + row('Site', clean_(d.site, 80)) + '</table>' +
    '<a href="' + sheetUrl + '" style="' + F + 'display:inline-block;margin-top:14px;font-size:14px;font-weight:600;color:#0071e3;text-decoration:none">Open the sign-up sheet →</a></div></div>';
}

/** Run from the editor to email yourself a preview of the welcome email. */
function sendTestWelcome() {
  const to = Session.getEffectiveUser().getEmail();
  GmailApp.sendEmail(to, 'Welcome to Inkdesk (preview)', welcomeText_('Amr'), Object.assign({ htmlBody: welcomeHtml_('Amr') }, fromOptions_()));
  Logger.log('Preview sent to ' + to + ' from ' + (fromOptions_().from || to));
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000);
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const site = String(d.site || '');
    if (ALLOWED_SITES.indexOf(site) < 0) return out_({ ok: false, error: 'site' });
    if (d.hp) return out_({ ok: true, isNew: false });                       // honeypot filled: bot
    const email = clean_(d.email, 200).toLowerCase();
    const name = clean_(d.name, 100);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return out_({ ok: false, error: 'email' });
    const sh = getSheet_();
    const now = new Date();
    const last = sh.getLastRow();
    const emails = last > 1 ? sh.getRange(2, 1, last - 1, 1).getValues().map(r => String(r[0]).toLowerCase()) : [];
    const idx = emails.indexOf(email);
    if (idx < 0) {
      const tooFast = d.kind === 'signup' && Number(d.t || 0) < 1500;    // filled in under 1.5 s: bot
      const flood = hourCount_() > MAX_NEW_PER_HOUR;
      let welcome = 'not sent: ' + (tooFast ? 'too fast' : flood ? 'hourly limit' : d.kind !== 'signup' ? 'not a sign-up' : '');
      const row = [email, name, now, now, 1, clean_(d.ua, 120), clean_(d.ref, 120), clean_(site, 80), clean_(d.consent, 80), ''];
      if (!tooFast && !flood && d.kind === 'signup') {
        if (MailApp.getRemainingDailyQuota() > KEEP_QUOTA_FOR_OWNER) {
          try {
            const first = name.split(' ')[0] || 'there';
            const opts = fromOptions_();
            GmailApp.sendEmail(email, 'Welcome to Inkdesk, ' + first, welcomeText_(first), Object.assign({ htmlBody: welcomeHtml_(first) }, opts));
            welcome = 'sent ' + Utilities.formatDate(now, 'Asia/Dubai', 'yyyy-MM-dd HH:mm') + (opts.from ? ' from ' + opts.from : '');
          } catch (err) { welcome = 'not sent: ' + String(err).slice(0, 80); }
        } else welcome = 'not sent: daily email limit';
      }
      row[9] = welcome;
      sh.appendRow(row);
      if (!tooFast && MailApp.getRemainingDailyQuota() > 0) {
        try {
          const url = sh.getParent().getUrl();
          const n = sh.getLastRow() - 1;
          NOTIFY.forEach(to => {   // one email per address, so each inbox gets its own copy
            try {
              MailApp.sendEmail({ to: to, subject: 'New Inkdesk user #' + n + ': ' + (name || email), name: 'Inkdesk alerts',
                htmlBody: alertHtml_(name, email, welcome, d, url, n),
                body: (name || 'Someone') + ' (' + email + ') registered on Inkdesk.\nWelcome email: ' + welcome +
                      '\nDevice: ' + clean_(d.ua, 120) + '\nCame from: ' + (clean_(d.ref, 120) || 'direct link') + '\n\nAll users: ' + url });
            } catch (e) { console.error('Alert to ' + to + ' failed: ' + e); }
          });
        } catch (err) { console.error('Alert failed: ' + err); }
      }
      return out_({ ok: true, isNew: true, welcome: welcome.indexOf('sent ') === 0 });
    }
    const r = idx + 2;
    sh.getRange(r, 4).setValue(now);
    sh.getRange(r, 5).setValue((Number(sh.getRange(r, 5).getValue()) || 0) + 1);
    if (name && !sh.getRange(r, 2).getValue()) sh.getRange(r, 2).setValue(name);
    return out_({ ok: true, isNew: false });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet() { return out_({ ok: true, service: 'inkdesk-registrations' }); }

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
