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

function getSheet_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('SHEET_ID');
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

function welcomeHtml_(first) {
  return '<div style="font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Helvetica,Arial,sans-serif;max-width:520px;margin:0 auto;color:#1d1d1f;line-height:1.5">' +
    '<h1 style="font-size:26px;letter-spacing:-.02em;margin:24px 0 8px">Welcome to Inkdesk, ' + esc_(first) + '.</h1>' +
    '<p style="font-size:16px;color:#424245">Thank you for signing up. Inkdesk is a free PDF toolkit with open code anyone can study and build on. Everything runs inside your browser, so your files never leave your device.</p>' +
    '<p style="margin:22px 0"><a href="' + SITE_URL + '" style="background:#0071e3;color:#fff;text-decoration:none;padding:11px 20px;border-radius:980px;font-weight:600;display:inline-block">Open Inkdesk</a></p>' +
    '<p style="font-size:15px;color:#424245;margin:0 0 6px"><b>Things you can do</b></p>' +
    '<ul style="font-size:15px;color:#424245;padding-left:20px;margin:0 0 18px">' +
    '<li>Edit text, sign, comment and fill forms</li><li>Merge, split, compress, protect and unlock</li>' +
    '<li>Convert Word, Excel and PowerPoint to PDF</li><li>Press <b>?</b> in the editor for keyboard shortcuts</li></ul>' +
    '<p style="font-size:13px;color:#86868b;border-top:1px solid #e5e5ea;padding-top:14px">This is the only email you will get from Inkdesk. You received it because you registered at ' + SITE_URL.replace('https://', '') + '. ' +
    'To have your name and email deleted, reply with the word DELETE. Privacy Policy: ' + SITE_URL + '/privacy.html</p></div>';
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
            MailApp.sendEmail({ to: email, subject: 'Welcome to Inkdesk', name: 'Inkdesk',
              htmlBody: welcomeHtml_(name.split(' ')[0] || 'there'),
              body: 'Welcome to Inkdesk. Open it at ' + SITE_URL + '\nThis is the only email you will get. Reply DELETE to have your details removed.' });
            welcome = 'sent ' + Utilities.formatDate(now, 'Asia/Dubai', 'yyyy-MM-dd HH:mm');
          } catch (err) { welcome = 'not sent: ' + String(err).slice(0, 80); }
        } else welcome = 'not sent: daily email limit';
      }
      row[9] = welcome;
      sh.appendRow(row);
      const owner = Session.getEffectiveUser().getEmail();
      if (owner && !tooFast && MailApp.getRemainingDailyQuota() > 0) {
        MailApp.sendEmail({ to: owner, subject: 'New Inkdesk user: ' + (name || email),
          body: (name || 'Someone') + ' (' + email + ') registered on Inkdesk.\nWelcome email: ' + welcome +
                '\nDevice: ' + clean_(d.ua, 120) + '\nCame from: ' + (clean_(d.ref, 120) || 'direct link') + '\n\nAll users: ' + sh.getParent().getUrl() });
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
