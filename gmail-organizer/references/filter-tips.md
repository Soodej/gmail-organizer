# Writing filters that catch the right mail

Lessons from a real clean-up. Read before writing the filter plan.

## Filters match words, not meaning
A filter does not understand an email; it only sees words. So:
- **Test every filter as a search first.** Whatever you would put in the filter, type into Gmail's search box (`from:(a.com OR b.com)`, `subject:(invoice OR receipt)`). Look at how many results there are and at the first page. Adjust until it looks right.
- **Use two conditions when one word is too common.** "Interview" alone catches newsletters ("an interview with our CEO"). What worked: an interview word AND a job word, e.g. words `(interview OR "phone screen" OR gesprek) (job OR position OR vacancy OR vacature OR sollicitatie)`.
- **Exclude look-alikes.** Application confirmations also mention "interview" ("we will invite you for an interview if..."). Use `not_words: ["thank you for applying"]` for the Interviews filter, and a separate filter that sends those confirmations (by subject) to Applies.
- **Money words only in the subject.** "Payment", "invoice" and "refund" appear in the body of almost every shop email. A body-wide Money filter filed about 150 wrong emails; matching the subject only (`subject: ["invoice", "receipt", "factuur", "payment", "refund", "statement"]`) fixed it.
- **Keep people out of automated folders.** A friend writing "any news on that job?" should not land in Job search. Add `-from:(friend@example.com OR mum@example.com)` to the `words` of job, money and shopping filters, and give those people their own Personal filter.

## Sender lists
- Build them from the survey: the biggest senders and domains.
- A whole domain catches all its addresses (`shop.example` matches `news@shop.example` and `orders@shop.example`). Use the full address when one company sends both useful and useless mail from different addresses.
- Very long conditions (about 1,500 characters) are rejected by Gmail; `make_filters.py` warns. Split into two filters with the same folder.
- One company can belong to a folder other than its name suggests: in the original clean-up, mail from a client company belonged in the folder of the employer the project was for. Ask about senders that don't obviously fit.

## Inbox or not
- **Folder only** (mail stays in the inbox): best for anything the person might need to act on. The nightly tidy moves it out once read.
- **Skip the inbox**: only for pure noise (job alert digests, social notifications, application confirmations). Gmail's search still finds it.
- **Mark as read** together with skip the inbox, otherwise folders fill up with unread counts.
- One email can match several filters and get two folders. That is fine in Gmail.

## After importing
- Ticking "Apply new filters to existing email" files old mail too, but only on import. Filters made later in Gmail's own filter screen ask the same with "Also apply filter to matching conversations".
- Open each new folder and read the newest 20 to 30 subjects. Wrongly filed mail: remove the folder from it, fix the filter, delete the old filter, import the fixed one.
- Filters only act on new mail and the one-time apply. Mail that should have been caught but wasn't needs a filter change and another apply.

## Mail apps (Outlook, Apple Mail)
- Gmail folders appear as ordinary folders. Moving an email to a folder in the app removes it from the inbox and adds the folder in Gmail.
- **Copying** an email to a folder (Option-drag) does not add a folder to the original: Gmail receives a second copy of the message, in the same conversation, carrying the folder. Scripts must look at whole conversations, which `inbox-tidy.gs` does. Deleting the copy later leaves the original.
- Folders whose names start with "[" are made by the mail app (for example "[Imap]/Drafts"); ignore them.
- Mail app rules run only while the app is open; Gmail filters always run. Prefer Gmail filters.
