#!/usr/bin/env python3
"""Build a Gmail filters file (mailFilters.xml) from a simple plan, ready to import.

Usage:
  python3 make_filters.py plan.json [mailFilters.xml]

The plan is JSON:
  {"filters": [
     {"label": "Online Orders", "from": ["orders@shop.example", "store.example"]},
     {"label": "Money", "subject": ["invoice", "receipt", "payment due"]},
     {"label": "Job search/Job alerts", "from": "jobalerts@jobsite.example",
      "skip_inbox": true, "mark_read": true},
     {"label": "Job search/Interviews",
      "words": "(interview OR \\"phone screen\\") (job OR position OR vacancy)",
      "not_words": ["thank you for applying"]}
  ]}

Fields of one filter (one folder per filter; give at least one condition;
all conditions in one filter must match):
  label        folder name (required). "Money/Bills" makes a sub-folder.
  from, to     address, whole domain, or name. A list means "any of these".
  subject      words in the subject. A list means "any of these".
  words        Gmail search words anywhere in the email; search operators work,
               e.g. "-from:(mum@example.com OR dad@example.com)". A list means "any of these".
  not_words    skip emails containing any of these.
  has_attachment  true or false
Actions (optional, default false):
  skip_inbox, mark_read, star, never_spam, always_important, never_important

Filters that delete or forward mail are not supported, on purpose.
List items with spaces are put in quotes ("payment due"). A plain string in
"words" or "not_words" is used exactly as written.
"""
import json
import random
import re
import sys
import time
import xml.etree.ElementTree as ET
from datetime import datetime, timezone

ATOM = "http://www.w3.org/2005/Atom"
APPS = "http://schemas.google.com/apps/2006"
CONDITIONS = {"from": "from", "to": "to", "subject": "subject",
              "words": "hasTheWord", "not_words": "doesNotHaveTheWord"}
ACTIONS = {"skip_inbox": "shouldArchive", "mark_read": "shouldMarkAsRead",
           "star": "shouldStar", "never_spam": "shouldNeverSpam",
           "always_important": "shouldAlwaysMarkAsImportant",
           "never_important": "shouldNeverMarkAsImportant"}
REFUSED = {"forward", "forward_to", "forwardto", "delete", "trash", "shouldtrash"}
# Names Gmail uses itself. "Promos", "Travel" and "Trips" were refused in practice.
RESERVED = {"inbox", "sent", "sent mail", "spam", "trash", "bin", "drafts", "starred",
            "important", "chats", "scheduled", "snoozed", "all mail", "promos",
            "promotions", "social", "updates", "forums", "travel", "trips", "purchases"}
MAX_LEN = 1500   # Gmail rejects filters with very long conditions; split long sender lists


def term(item):
    item = str(item).strip()
    if not item:
        return item
    looks_like_operator = re.match(r"^-?\w+:\S", item)   # e.g. from:x, subject:(a b)
    if any(c.isspace() for c in item) and item[0] not in "\"({-" and not looks_like_operator:
        return '"%s"' % item
    return item


def value(key, v):
    if isinstance(v, list):
        items = [term(x) for x in v if str(x).strip()]
        return " OR ".join(items)
    if key in ("words", "not_words"):
        return str(v).strip()
    return term(v)


def build(plan):
    filters = plan.get("filters") if isinstance(plan, dict) else plan
    if not isinstance(filters, list) or not filters:
        sys.exit('The plan needs a "filters" list with at least one filter.')
    errors, warnings, entries = [], [], []
    for n, f in enumerate(filters, 1):
        where = "filter %d (%s)" % (n, f.get("label", "no label") if isinstance(f, dict) else "?")
        if not isinstance(f, dict):
            errors.append("%s: must be an object" % where)
            continue
        label = str(f.get("label", "")).strip()
        if not label:
            errors.append("%s: needs a label" % where)
        if label.lower() in RESERVED:
            warnings.append('%s: Gmail may refuse the folder name "%s"; choose another' % (where, label))
        props = [("label", label)]
        for key, v in f.items():
            k = key.lower()
            if k == "label":
                continue
            if k in REFUSED:
                errors.append("%s: '%s' is not supported (no deleting or forwarding)" % (where, key))
            elif key in CONDITIONS:
                val = value(key, v)
                if val:
                    props.append((CONDITIONS[key], val))
                    if len(val) > MAX_LEN:
                        warnings.append("%s: '%s' is %d characters; split it into two filters (about %d max)"
                                        % (where, key, len(val), MAX_LEN))
            elif key == "has_attachment":
                if v is True:
                    props.append(("hasAttachment", "true"))
            elif key in ACTIONS:
                if not isinstance(v, bool):
                    errors.append("%s: '%s' must be true or false" % (where, key))
                elif v:
                    props.append((ACTIONS[key], "true"))
            else:
                errors.append("%s: unknown field '%s'" % (where, key))
        if not any(p[0] in CONDITIONS.values() or p[0] == "hasAttachment" for p in props):
            errors.append("%s: needs at least one condition (from, to, subject, words...)" % where)
        entries.append(props)
    return entries, errors, warnings


def write(entries, path):
    ET.register_namespace("", ATOM)
    ET.register_namespace("apps", APPS)
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    stamp = "z%019d" % int(time.time() * 1000)
    ids = ["%s*%019d" % (stamp, random.randrange(10 ** 18, 10 ** 19)) for _ in entries]
    feed = ET.Element("{%s}feed" % ATOM)
    ET.SubElement(feed, "{%s}title" % ATOM).text = "Mail Filters"
    ET.SubElement(feed, "{%s}id" % ATOM).text = "tag:mail.google.com,2008:filters:" + ",".join(ids)
    ET.SubElement(feed, "{%s}updated" % ATOM).text = now
    for fid, props in zip(ids, entries):
        e = ET.SubElement(feed, "{%s}entry" % ATOM)
        ET.SubElement(e, "{%s}category" % ATOM, term="filter")
        ET.SubElement(e, "{%s}title" % ATOM).text = "Mail Filter"
        ET.SubElement(e, "{%s}id" % ATOM).text = "tag:mail.google.com,2008:filter:" + fid
        ET.SubElement(e, "{%s}updated" % ATOM).text = now
        ET.SubElement(e, "{%s}content" % ATOM)
        for name, val in props:
            ET.SubElement(e, "{%s}property" % APPS, name=name, value=val)
    tree = ET.ElementTree(feed)
    if hasattr(ET, "indent"):
        ET.indent(tree)
    tree.write(path, encoding="UTF-8", xml_declaration=True)


def main():
    if len(sys.argv) < 2 or sys.argv[1] in ("-h", "--help"):
        print(__doc__)
        return
    out = sys.argv[2] if len(sys.argv) > 2 else "mailFilters.xml"
    with open(sys.argv[1], encoding="utf-8") as fh:
        plan = json.load(fh)
    entries, errors, warnings = build(plan)
    for w in warnings:
        print("WARNING: " + w, file=sys.stderr)
    if errors:
        for e in errors:
            print("ERROR: " + e, file=sys.stderr)
        sys.exit("Nothing written. Fix the plan and run again.")
    write(entries, out)
    print("Wrote %d filter(s) to %s" % (len(entries), out))
    for props in entries:
        d = dict(props)
        cond = "; ".join("%s: %s" % (k, d[k]) for k in
                         ("from", "to", "subject", "hasTheWord", "doesNotHaveTheWord", "hasAttachment") if k in d)
        acts = [a for a, p in (("skip inbox", "shouldArchive"), ("mark read", "shouldMarkAsRead"),
                               ("star", "shouldStar"), ("never spam", "shouldNeverSpam")) if p in d]
        print("  %s  <-  %s%s" % (d["label"], cond[:120] + ("..." if len(cond) > 120 else ""),
                                  ("  [" + ", ".join(acts) + "]") if acts else ""))


if __name__ == "__main__":
    main()
