/**
 * Inbox tidy. Part of the gmail-organizer skill.
 *
 * Every night it takes READ conversations out of the inbox when they already
 * have a folder (label). They stay in their folder and in All Mail; nothing is deleted.
 * Stays in the inbox: unread mail, mail without a folder, and mail also in "Hold".
 *
 * Hold: give an email the "Hold" folder to keep it in the inbox; remove Hold to let it go.
 * In Outlook or Apple Mail, Option-drag (copy) the email into Hold, and delete the copy
 * in Hold to release it. A mail app's copy reaches Gmail as a second message in the same
 * conversation, which is why this script looks at whole conversations.
 *
 * Setup: paste into a new project at script.google.com, add the Gmail service
 * (Services + > Gmail API > Add), Save.
 *   previewTidy   : lists what would move, moves nothing (see the log)
 *   tidyInbox     : tidies now
 *   setupNightly  : run once to tidy every night at about HOUR o'clock
 *   removeNightly : stops the nightly tidy
 * Optional "Tidy now" link: Deploy > New deployment > Web app, Execute as: Me,
 * Who has access: Only myself. Add ?preview=1 to the link to only report.
 */

// ---- Settings ----
var HOLD_LABEL = 'Hold';
var MOVE_STARRED = true;   // false: starred mail stays in the inbox
var HOUR = 2;              // nightly run, in the time zone of this script (Project Settings)
// ------------------

function tidyInbox() { return run_(false); }    // used by the nightly trigger
function previewTidy() { return run_(true); }   // test: lists, moves nothing

function doGet(e) {
  var preview = e && e.parameter && e.parameter.preview === '1';
  var r = run_(preview);
  var text = preview
    ? 'Preview: ' + r.moved + ' conversation(s) would move to their folders. Nothing was moved.'
    : 'Done: ' + r.moved + ' conversation(s) moved to their folders.';
  if (r.held) text += ' On hold: ' + r.held + '.';
  if (r.more) text += ' More left: open the link again.';
  return HtmlService.createHtmlOutput(
      '<div style="font:18px -apple-system,Helvetica,Arial,sans-serif;padding:24px">Inbox tidy<br><br>' +
      text + '</div>').setTitle('Inbox tidy');
}

function run_(dryRun) {
  var t0 = Date.now();
  var names = {};
  (Gmail.Users.Labels.list('me').labels || []).forEach(function (l) {
    if (l.type === 'user') names[l.id] = l.name;
  });
  var query = 'in:inbox -is:unread' + (MOVE_STARRED ? '' : ' -is:starred');
  var threads = [], pageToken;
  do {
    var res = Gmail.Users.Threads.list('me', {q: query, maxResults: 100, pageToken: pageToken});
    threads = threads.concat(res.threads || []);
    pageToken = res.nextPageToken;
  } while (pageToken && threads.length < 3000);

  var moved = 0, held = 0, more = false;
  for (var n = 0; n < threads.length; n++) {
    if (Date.now() - t0 > 5 * 60 * 1000) { more = true; break; }   // Google stops scripts at 6 minutes
    Utilities.sleep(200);   // Gmail limits how many reads per minute
    var th = threads[n], t = getThread_(th.id);
    var folder = false, hold = false, unread = false, subject = '';
    (t.messages || []).forEach(function (m) {
      var ids = m.labelIds || [];
      if (ids.indexOf('TRASH') >= 0 || ids.indexOf('SPAM') >= 0) return;
      if (ids.indexOf('UNREAD') >= 0) unread = true;
      ids.forEach(function (id) {
        var name = names[id];
        if (!name) return;
        if (name.toLowerCase() === HOLD_LABEL.toLowerCase()) hold = true;
        else if (name.charAt(0) !== '[') folder = true;   // "[...]" labels are made by mail apps, not real folders
      });
      if (!subject) (m.payload.headers || []).forEach(function (h) { if (h.name === 'Subject') subject = h.value; });
    });
    if (hold && folder && !unread) { held++; if (dryRun) console.log('ON HOLD: ' + subject); }
    if (unread || hold || !folder) continue;
    if (dryRun) console.log('WOULD MOVE: ' + subject);
    else Gmail.Users.Threads.modify({removeLabelIds: ['INBOX']}, 'me', th.id);
    moved++;
  }
  console.log((dryRun ? 'Would move: ' : 'Moved out of the inbox: ') + moved + '; on hold: ' + held +
              (more ? '; stopped for time, more left (run again)' : ''));
  return {moved: moved, held: held, more: more};
}

function getThread_(id) {
  for (var i = 1; i <= 5; i++) {
    try {
      return Gmail.Users.Threads.get('me', id, {format: 'metadata', metadataHeaders: ['Subject']});
    } catch (e) {
      if (!/quota|rate/i.test(String(e)) || i === 5) throw e;
      Utilities.sleep(20000 * i);   // wait and try again
    }
  }
}

function setupNightly() {
  removeNightly();
  ScriptApp.newTrigger('tidyInbox').timeBased().everyDays(1).atHour(HOUR).nearMinute(0).create();
  console.log('Nightly tidy set for about ' + HOUR + ':00 (' + Session.getScriptTimeZone() + ')');
}

function removeNightly() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'tidyInbox') ScriptApp.deleteTrigger(t);
  });
  console.log('Nightly tidy removed');
}
