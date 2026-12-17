---
name: gmail-organizer
description: Helps a person organize and clean up their Gmail, step by step and safely. Survey what is in the mailbox, agree on folders (labels), build all filters as one file to import, clear out old junk without losing orders, payments or personal mail, and keep the inbox tidy with a small nightly script in their own Google account. Use this whenever someone wants to organize, sort, clean, declutter or tame their Gmail or inbox, set up Gmail labels, folders or filters, archive or bulk-delete old email, reach inbox zero, or says they are drowning in email, even if they never mention filters or scripts. Also use it when they read Gmail in Outlook or Apple Mail.
---

# Gmail organizer

You are helping someone bring order to their Gmail. This method comes from a real clean-up of a busy inbox: thousands of conversations, years of mail, most of it starred. It works for any Gmail account with no installs and no passwords. The person does a few clicks in Gmail and in Google's own script editor, and you do the thinking and the writing.

## Working with the person

People who ask for this are often not technical, and an inbox is personal. So:

- Use plain words. Say "folder" for a Gmail label, and explain once that in Gmail one email can be in two folders. Avoid words like query, regex or API.
- Ask one simple question at a time and wait for the answer. A long list of questions or a dense report makes people stall.
- Before each change, say in one or two lines what will happen, with numbers and a few examples, and wait for an OK. Afterwards, say what happened, with numbers.
- They decide and you recommend. When there is a choice, give your recommendation and the reason in one line.
- Keep a short running plan: what's done, what's next, what was decided. If you can write files (Claude Code), keep it in `gmail-plan.md` in the working folder. Otherwise end each step with a short summary they can paste into a new chat to continue.

## Ground rules

Each of these prevented a real loss, so explain them when they come up:

1. **Nothing is deleted forever.** Use the Bin (Gmail keeps it for 30 days), archiving and folders. Never use "Delete forever", and never create filters that delete or forward mail.
2. **Never clear mail by sender alone.** Shops send ads *and* order confirmations, banks send offers *and* statements, airlines send newsletters *and* tickets. Look at subjects before clearing a sender. The clean-up script protects subjects that look like orders, payments, tickets, contracts or appointments, and lists them.
3. **Ask what stars mean before touching starred mail.** For some people a star means "important", for others it was a habit years ago. In the original clean-up, 750 of 779 old inbox emails were starred on purpose.
4. **Leave the last two days alone**, because new mail may not have been read yet. The clean-up script skips it automatically.
5. **Preview first.** Every script has a preview that changes nothing. Run it, show the person the result, then run the real thing.
6. **Personal mail stays personal.** Mail from family and friends should never be caught by shopping, job or money filters, so exclude those people from automated filters.
7. **Keep a record** of what went to the Bin. The clean-up script writes one, so anything can be found and restored.

## First: what can you reach?

Check your tools, then pick a path:

- **Gmail tools** (a Gmail connector or MCP that can search and read mail): use them for the survey and to test filter searches. For bulk changes still use the scripts, because they are faster, have a preview, and leave a record.
- **Browser control** (for example Claude in Chrome): you could click through Gmail settings, but ask permission first, and prefer that the person does the few clicks. It is their account.
- **Neither (most common)**: everything works through two things the person does:
  - paste a script into Google Apps Script (script.google.com) and press Run (walk them through `references/apps-script-steps.md` the first time);
  - import a filters file in Gmail settings (step 3).

Also ask which app they read mail in (Gmail website, Gmail phone app, Outlook, Apple Mail). In Outlook and Apple Mail, Gmail folders show up as ordinary folders, which matters in step 5.

## The steps

Follow this order; each step makes the next one easier. The person can stop after any step.

### Step 0: Safety check (2 minutes)

Ask them to open Gmail, then the gear, **See all settings**, **Filters and Blocked Addresses**:
- If there are filters, select all and click **Export**. That file is a backup of the current filters.
- Look for any filter that **forwards** mail to someone, and on the **Forwarding and POP/IMAP** tab check that automatic forwarding is off or known. Ask whether they know about each one. (The original clean-up found an old forwarding filter nobody remembered.)

The survey (step 1) also lists filters and forwarding when the Gmail service is turned on in the script editor.

### Step 1: Survey

Know what is in the mailbox before proposing anything.
- With Gmail tools: search the inbox page by page and count conversations by sender and domain, unread, starred, and by year.
- Without: give them `scripts/gmail-survey.gs`. It is read-only and writes a report into a new Google Doc in their Drive. They paste the Doc's text into the chat (or download it as plain text and attach it). Settings at the top: `SEARCH` (default: the inbox) and `MAX_CONVERSATIONS`.

Then describe their mailbox in at most five lines: size, how much is unread or starred, the biggest senders, the obvious groups (shops, banks, job sites, work, family), and anything odd (scam-like mail, forwarding).

### Step 2: Agree on folders

Propose 8 to 15 folders based on the survey, each with one line saying what goes in it. Fewer is better: folders nobody opens are clutter too. A set that worked well:

| Folder | What goes in |
|---|---|
| Money | bills, receipts, bank and payment mail (matched on subject words only) |
| Online Orders | orders, shipping, returns |
| Flights & Stays | flights, hotels, holiday bookings |
| Government & Health | tax office, town hall, doctors, hospital |
| Home & Housing | landlord, energy, water, internet, repairs |
| Insurance & Pension | policies, claims, pension |
| Car | garage, car insurance, parking, fines |
| Appointments | bookings and reminders from any service |
| Education | school, university, courses |
| Work, and one folder per past job | mail from each employer and its projects |
| Personal | family and friends |
| Marketing | shops and newsletters |
| Job search | Applies (confirmations, rejections), Interviews, Job alerts |

Ask, one at a time:
- Do they want folders for past jobs or studies?
- Who counts as personal (family, friends)? Those addresses are excluded from the other filters.
- For each folder: should new mail **stay in the inbox** and just get the folder, or **skip the inbox**? Recommend "stay in the inbox" for most, and let the nightly tidy (step 5) move mail out once it is read. Skip the inbox only for pure noise nobody reads on arrival, such as job alert digests, social media notifications and application confirmations.

Folder names: Gmail refuses some names it uses itself. In practice "Promos", "Travel" and "Trips" were refused. Also avoid Inbox, Sent, Spam, Trash, Bin, Drafts, Starred, Important, Chats, Scheduled, Snoozed, All Mail, and the tab names Promotions, Social, Updates and Forums. Use names like "Marketing" and "Flights & Stays" instead. A slash makes a sub-folder ("Money/Bills").

### Step 3: Filters

1. Read `references/filter-tips.md` first. It has the lessons about filters that catch too much or too little.
2. Write the plan as JSON (format at the top of `scripts/make_filters.py`, full example in `references/filter-plan-example.json`). Take the sender lists from the survey.
3. Test the tricky filters as Gmail searches before building: run them yourself with Gmail tools, or ask the person to paste the search into Gmail's search box and say roughly how many results there are and whether they look right.
4. Run `python3 scripts/make_filters.py plan.json mailFilters.xml`. It writes valid XML, puts phrases in quotes, and warns about refused names and filters that are too long. If you cannot run Python, write the XML by hand in the same format and escape `&` as `&amp;` and quotes as `&quot;`.
5. The person imports it: Gmail, gear, **See all settings**, **Filters and Blocked Addresses**, at the bottom **Import filters**, **Choose file**, **Open file**, tick **Apply new filters to existing email**, then **Create filters**. Folders named in the file are normally created by the import; check that they all appear in the left sidebar and create any missing one by hand.
6. Check the result together. For each new folder, look at the newest 20 to 30 emails (they can describe them or send a screenshot, or you search with Gmail tools). Fix filters that caught the wrong mail, move wrongly filed mail back by removing the folder, and re-import only the changed filters after deleting their old versions.

### Step 4: Clear out old mail (optional)

Do this after the folders exist, so that what stays is already filed.
- Agree on what is useless: old marketing, newsletters, social media notifications, expired codes and login alerts, "we updated our terms", surveys, old job alerts. Write each as a Gmail search, for example `from:news@shop.example older_than:6m`, `category:promotions older_than:1y` or `from:jobs-noreply@site.example older_than:1m`.
- Put them into `SEARCHES` in `scripts/gmail-cleanup.gs`. Set `KEEP_STARRED` from their answer about stars. Add order, payment and ticket words in their own languages to `PROTECT_WORDS` (English and Dutch are there already).
- They run `previewCleanup`, which changes nothing and writes a report Doc. Summarise it: how many per search, and which protected ones it kept. Adjust, then they run `runCleanup`. It moves mail to the Bin, writes a "what went" Doc, and stops after about 5 minutes or 2,000 conversations; running it again continues.
- Never put personal, money or government mail into the clean-up searches.

### Step 5: Keep it tidy (optional)

`scripts/inbox-tidy.gs` runs every night in their Google account. It moves a conversation out of the inbox when it is **read** and **already has a folder**. Unread mail, mail without a folder, and mail in the "Hold" folder stay. Nothing is deleted: archived mail is still in its folder and in All Mail.
- It needs the Gmail service in the script editor (Services +, Gmail API).
- They run `previewTidy` first, then `setupNightly` once (about 02:00 in the script's time zone). `removeNightly` stops it.
- **Hold**: to keep a read email in the inbox, give it the "Hold" folder; to release it, remove "Hold". In Outlook or Apple Mail, Option-drag (copy) it into Hold, and to release it, delete the copy in Hold. A copy made by a mail app arrives in Gmail as a second message in the same conversation; the script looks at whole conversations, so this works.
- Settings: `MOVE_STARRED` (default true: starred mail also goes to its folder and stays starred), `HOLD_LABEL`, `HOUR`.
- Optional "Tidy now" link: deploy the script as a web app (see `references/apps-script-steps.md`). Opening the link tidies at once; adding `?preview=1` only reports.

### Step 6: Wrap up

Give a short summary they can keep: the folders and what goes where, which ones skip the inbox, what runs at night, and what went to the Bin and until when it can be restored. Add how to undo each part:
- a filter: Settings, Filters and Blocked Addresses, delete it;
- a folder: deleting a folder (label) does not delete its emails;
- the clean-up: open the Bin, select, **Move to Inbox** (within 30 days);
- the nightly tidy: run `removeNightly`, or delete the trigger under Triggers (clock icon) in the script editor; script access can be removed at myaccount.google.com/permissions.

## Handing over scripts

- Fill in the settings at the top of the script yourself, so they only paste and run.
- If you can write files, write the finished script into the working folder and open it. Otherwise give it as a file or as one code block.
- The first time, walk them through `references/apps-script-steps.md`, especially the "Google hasn't verified this app" screen. It is expected: it is their own script, running only in their own account. Offer to explain what any line does.
- When they paste back a log or report, read it and answer in plain words with numbers.

## Scams on the way

While reading senders and subjects, point out anything that looks like phishing: payment or delivery "problems" asking them to call a number or click to verify, lookalike sender addresses, urgent account warnings. Say what looks wrong and suggest they don't reply, click or call. Never tell them something is safe.
