/**
 * Gmail clean-up. Part of the gmail-organizer skill.
 *
 * Moves old, useless mail to the Bin, safely:
 *   previewCleanup : changes nothing; writes a report Doc of what would go.
 *   runCleanup     : moves those conversations to the Bin and writes a Doc listing what went.
 * Gmail keeps the Bin for 30 days, so everything can be restored until then
 * (open Bin, select, "Move to Inbox").
 *
 * Safety:
 *  - Mail from the last 2 days is never touched.
 *  - Starred mail is kept while KEEP_STARRED is true.
 *  - A conversation is kept if any of its subjects contains a word from PROTECT_WORDS
 *    (orders, payments, tickets, contracts...). Kept ones are listed in the report
 *    so you can decide about them yourself.
 *  - Each run stops after about 5 minutes or MAX_PER_RUN conversations. Run it again to continue.
 *
 * How: paste into a new project at script.google.com, fill in SEARCHES, Save,
 * choose "previewCleanup", Run. Read the report. Then choose "runCleanup", Run.
 */

// ---- Settings ----
// One Gmail search per line. Test each one in Gmail's search box first.
var SEARCHES = [
  // 'from:newsletter@shop.example older_than:6m',
  // 'category:promotions older_than:1y',
  // 'from:notifications@social.example older_than:3m',
];
var KEEP_STARRED = true;
var MAX_PER_RUN = 2000;
// Subjects with these words are never moved. Add words in your own languages.
var PROTECT_WORDS = [
  'order', 'bestelling', 'receipt', 'invoice', 'factuur', 'payment', 'betaling', 'paid', 'betaald',
  'refund', 'terugbetaling', 'statement', 'afschrift', 'ticket', 'booking', 'boeking',
  'reservation', 'reservering', 'confirmation', 'bevestiging', 'delivery', 'bezorg', 'shipped',
  'verzonden', 'return', 'retour', 'warranty', 'garantie', 'contract', 'subscription',
  'abonnement', 'tax', 'belasting', 'policy', 'polis', 'appointment', 'afspraak'
];
// ------------------

function previewCleanup() { cleanup_(true); }
function runCleanup() { cleanup_(false); }

function cleanup_(dryRun) {
  if (!SEARCHES.length) throw new Error('Add at least one search to SEARCHES first.');
  var t0 = Date.now(), tz = Session.getScriptTimeZone();
  var protect = protectRegex_();
  var seen = {}, report = [], total = 0, totalKept = 0, stopped = false;

  SEARCHES.forEach(function (search) {
    if (stopped) return;
    var q = search + ' older_than:2d' + (KEEP_STARRED ? ' -is:starred' : '');
    var gone = [], kept = [], start = 0;
    while (true) {
      if (Date.now() - t0 > 5 * 60 * 1000 || total >= MAX_PER_RUN) { stopped = true; break; }
      var page = GmailApp.search(q, start, Math.min(100, MAX_PER_RUN - total));
      if (!page.length) break;
      var msgs = GmailApp.getMessagesForThreads(page);
      var toBin = [], keptHere = 0;
      page.forEach(function (t, i) {
        var id = t.getId(), m = msgs[i];
        var isProtected = m.some(function (x) { return protect.test(x.getSubject() || ''); });
        if (isProtected) {
          keptHere++;
          if (!seen[id]) { seen[id] = 1; kept.push(line_(m, tz)); }
        } else if (!seen[id]) {
          seen[id] = 1;
          toBin.push(t);
          gone.push(line_(m, tz));
        }
      });
      for (var k = 0; k < toBin.length; k += 100) {
        if (!dryRun) GmailApp.moveThreadsToTrash(toBin.slice(k, k + 100));
      }
      total += toBin.length;
      // Moved conversations leave the results; kept ones stay, so step past them.
      start += dryRun ? page.length : keptHere;
    }
    totalKept += kept.length;
    report.push('SEARCH: ' + search);
    report.push((dryRun ? 'Would move to Bin: ' : 'Moved to Bin: ') + gone.length + ' | Kept (protected subject): ' + kept.length);
    if (kept.length) { report.push('  Kept:'); kept.forEach(function (x) { report.push('    ' + x); }); }
    if (gone.length) { report.push(dryRun ? '  Would go:' : '  Went:'); gone.forEach(function (x) { report.push('    ' + x); }); }
    report.push('');
  });

  var title = (dryRun ? 'Gmail clean-up PREVIEW ' : 'Gmail clean-up, moved to Bin ') +
              Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm');
  var head = [title,
              (dryRun ? 'Would move: ' : 'Moved: ') + total + ' conversation(s). Kept because of the subject: ' + totalKept + '.',
              stopped ? 'Stopped for time or the per-run limit: run it again to continue.' : 'All searches finished.',
              dryRun ? 'Nothing was changed.' : 'Restore from the Bin within 30 days if needed.',
              ''];
  var doc = DocumentApp.create(title);
  doc.getBody().setText(head.concat(report).join('\n'));
  doc.saveAndClose();
  console.log(head.join('\n'));
  console.log('Report: ' + doc.getUrl());
}

function line_(msgs, tz) {
  var first = msgs[0], last = msgs[msgs.length - 1];
  return Utilities.formatDate(last.getDate(), tz, 'yyyy-MM-dd') + ' | ' + first.getFrom() +
         ' | ' + (first.getSubject() || '(no subject)').slice(0, 90);
}

function protectRegex_() {
  var parts = PROTECT_WORDS.map(function (w) {
    var e = String(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return /^[A-Za-z0-9 ]+$/.test(w) ? '\\b' + e : e;   // \b only works for Latin letters
  });
  return new RegExp(parts.join('|'), 'i');
}
