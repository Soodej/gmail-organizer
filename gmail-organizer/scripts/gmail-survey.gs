/**
 * Gmail survey (read-only). Part of the gmail-organizer skill.
 *
 * Looks at your newest conversations and writes an overview into a new Google Doc
 * in your Drive, so Claude can suggest folders and filters. It changes nothing in Gmail.
 *
 * How: paste this into a new project at script.google.com, Save, choose
 * "surveyMailbox" at the top, press Run. Open the Doc link shown in the log,
 * copy all its text and paste it to Claude (or File > Download > Plain text,
 * and attach that file).
 * Optional: turn on the Gmail service (Services + > Gmail API) to also list your
 * existing filters and forwarding.
 *
 * The report contains sender names and email subjects. Share it only with Claude.
 */

// ---- Settings ----
var SEARCH = 'in:inbox';         // what to look at; all mail: 'in:anywhere -in:spam -in:trash'
var MAX_CONVERSATIONS = 3000;    // newest first
var TOP_SENDERS = 150;           // how many senders to list
var TOP_DOMAINS = 60;            // how many sender domains to list
// ------------------

function surveyMailbox() {
  var t0 = Date.now();
  var tz = Session.getScriptTimeZone();
  var me = (Session.getEffectiveUser().getEmail() || '').toLowerCase();

  var threads = [];
  for (var start = 0; start < MAX_CONVERSATIONS; start += 500) {
    var page = GmailApp.search(SEARCH, start, Math.min(500, MAX_CONVERSATIONS - start));
    threads = threads.concat(page);
    if (page.length < 500) break;
  }

  var senders = {}, domains = {}, years = {};
  var seen = 0, unread = 0, starred = 0, stoppedEarly = false;
  for (var b = 0; b < threads.length; b += 100) {
    if (Date.now() - t0 > 4.5 * 60 * 1000) { stoppedEarly = true; break; }   // Google stops scripts at 6 minutes
    var all = GmailApp.getMessagesForThreads(threads.slice(b, b + 100));
    all.forEach(function (msgs) {
      if (!msgs.length) return;
      // The sender of a conversation: its first message not sent by you.
      var first = msgs[0];
      for (var i = 0; i < msgs.length; i++) {
        if (msgs[i].getFrom().toLowerCase().indexOf(me) < 0) { first = msgs[i]; break; }
      }
      var last = msgs[msgs.length - 1];
      var isUnread = msgs.some(function (m) { return m.isUnread(); });
      var isStarred = msgs.some(function (m) { return m.isStarred(); });
      var from = first.getFrom();
      var addr = ((from.match(/<([^>]+)>/) || [null, from])[1] || '').trim().toLowerCase();
      var domain = addr.indexOf('@') >= 0 ? addr.split('@')[1] : addr;
      var date = last.getDate();

      seen++;
      if (isUnread) unread++;
      if (isStarred) starred++;
      years[date.getFullYear()] = (years[date.getFullYear()] || 0) + 1;
      domains[domain] = (domains[domain] || 0) + 1;

      var s = senders[addr];
      if (!s) s = senders[addr] = {from: from, n: 0, unread: 0, starred: 0, newest: date, oldest: date, subjects: []};
      s.n++;
      if (isUnread) s.unread++;
      if (isStarred) s.starred++;
      if (date > s.newest) s.newest = date;
      if (date < s.oldest) s.oldest = date;
      var subj = (first.getSubject() || '(no subject)').slice(0, 70);
      if (s.subjects.length < 3 && s.subjects.indexOf(subj) < 0) s.subjects.push(subj);
    });
  }

  var ym = function (d) { return Utilities.formatDate(d, tz, 'yyyy-MM'); };
  var L = [];
  L.push('GMAIL SURVEY ' + Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm'));
  L.push('Searched: ' + SEARCH);
  L.push('Conversations looked at: ' + seen +
         (threads.length >= MAX_CONVERSATIONS ? ' (newest ' + MAX_CONVERSATIONS + ' only; there are more)' : '') +
         (stoppedEarly ? ' (stopped early for time)' : ''));
  L.push('Of these: unread ' + unread + ', starred ' + starred);
  L.push('Unread conversations in the whole inbox: ' + GmailApp.getInboxUnreadCount());
  L.push('By year of last message: ' + Object.keys(years).sort().reverse()
         .map(function (y) { return y + ': ' + years[y]; }).join(', '));
  var labels = GmailApp.getUserLabels().map(function (l) { return l.getName(); }).sort();
  L.push('Folders (labels) you already have (' + labels.length + '): ' + (labels.join(', ') || 'none'));
  L.push('');
  filtersSection_().forEach(function (x) { L.push(x); });
  L.push('');
  L.push('TOP SENDERS: conversations | unread | starred | oldest..newest | sender | sample subjects');
  Object.keys(senders).sort(function (a, b) { return senders[b].n - senders[a].n; })
    .slice(0, TOP_SENDERS).forEach(function (k) {
      var s = senders[k];
      L.push(s.n + ' | ' + s.unread + ' | ' + s.starred + ' | ' + ym(s.oldest) + '..' + ym(s.newest) +
             ' | ' + s.from + ' | ' + s.subjects.join(' / '));
    });
  L.push('');
  L.push('TOP DOMAINS: conversations | domain');
  Object.keys(domains).sort(function (a, b) { return domains[b] - domains[a]; })
    .slice(0, TOP_DOMAINS).forEach(function (d) { L.push(domains[d] + ' | ' + d); });

  var doc = DocumentApp.create('Gmail survey ' + Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm'));
  doc.getBody().setText(L.join('\n'));
  doc.saveAndClose();
  console.log(L.slice(0, 8).join('\n'));
  console.log('Full report (open, copy all, paste to Claude): ' + doc.getUrl());
}

// Existing filters and forwarding. Needs the Gmail service (Services + > Gmail API).
function filtersSection_() {
  if (typeof Gmail === 'undefined') {
    return ['Existing filters: not read (the Gmail service is off). Check Settings > Filters and Blocked Addresses by hand.'];
  }
  var out = [];
  try {
    var names = {};
    (Gmail.Users.Labels.list('me').labels || []).forEach(function (l) { names[l.id] = l.name; });
    var filters = Gmail.Users.Settings.Filters.list('me').filter || [];
    out.push('EXISTING FILTERS (' + filters.length + '):');
    filters.forEach(function (f, i) {
      var c = f.criteria || {}, a = f.action || {}, act = [];
      var crit = Object.keys(c).map(function (k) { return k + ': ' + c[k]; }).join('; ');
      (a.addLabelIds || []).forEach(function (id) {
        act.push(id === 'TRASH' ? 'DELETES' : id === 'STARRED' ? 'star' :
                 id === 'IMPORTANT' ? 'mark important' : 'folder "' + (names[id] || id) + '"');
      });
      (a.removeLabelIds || []).forEach(function (id) {
        act.push(id === 'INBOX' ? 'skip inbox' : id === 'UNREAD' ? 'mark read' :
                 id === 'SPAM' ? 'never spam' : 'remove "' + (names[id] || id) + '"');
      });
      if (a.forward) act.push('!! FORWARDS TO ' + a.forward);
      out.push((i + 1) + '. ' + crit + '  ->  ' + act.join(', '));
    });
    var fw = Gmail.Users.Settings.getAutoForwarding('me');
    out.push('Automatic forwarding of all mail: ' + (fw.enabled ? '!! ON, to ' + fw.emailAddress : 'off'));
  } catch (e) {
    out.push('Existing filters: could not read them (' + e.message + ')');
  }
  return out;
}
