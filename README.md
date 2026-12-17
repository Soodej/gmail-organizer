# Gmail Organizer: a Claude skill

Turn a messy Gmail into a tidy one, with Claude guiding you step by step.

The method comes from a real clean-up of a busy inbox with years of mail. Claude does the thinking and writing; you do a few clicks in Gmail. Nothing to install, and you never share your password.

## What it does

1. **Safety check**: backs up your current filters and looks for forwarding you might not know about.
2. **Survey**: a read-only look at who sends you what, so the plan fits *your* mail.
3. **Folders**: Claude suggests a short set (Money, Online Orders, Flights & Stays, Personal...) and you choose.
4. **Filters**: Claude writes all of them into one file, which you import in Gmail in one go. Old mail gets sorted too.
5. **Clean-up** (optional): old ads, newsletters and notifications go to the Bin. Orders, payments, tickets, starred and personal mail are protected. You see a preview first.
6. **Keep it tidy** (optional): a small nightly script in your own Google account moves *read* mail out of the inbox into its folder. Unread mail stays, and a "Hold" folder keeps anything you want in view.

## Is it safe?

- Nothing is deleted forever. Clean-up uses the Bin, which Gmail keeps for 30 days.
- Every script has a preview that changes nothing.
- The scripts run only inside your own Google account (Google Apps Script). Nobody else gets access.
- Claude asks before every change, and you can undo each part. At the end you get a summary that explains how.

## Install

**Claude app (web or desktop)**
1. Download [gmail-organizer.zip](gmail-organizer.zip) (open it, then the download button).
2. In Claude: **Settings**, **Capabilities**: make sure code execution / "Create and edit files" is on.
3. **Customize**, **Skills**, **+**, **Create skill**, **Upload a skill**, and choose the zip.

**Claude Code**

Unzip `gmail-organizer.zip` into `~/.claude/skills/` so you have `~/.claude/skills/gmail-organizer/SKILL.md`. Or simply tell Claude Code: *"Install the skill in the gmail-organizer folder of this repository: (paste this page's link)"*.

## Use

Start a chat and say something like:

> Help me organize my Gmail.

Claude asks one simple question at a time. Plan on about an hour for the whole thing, or stop after any step.

## What's inside

| File | What it is |
|---|---|
| `gmail-organizer/SKILL.md` | The method Claude follows |
| `gmail-organizer/scripts/gmail-survey.gs` | Read-only overview of your mailbox |
| `gmail-organizer/scripts/make_filters.py` | Builds the filters file you import in Gmail |
| `gmail-organizer/scripts/gmail-cleanup.gs` | Safe clean-up, with preview and a list of what went |
| `gmail-organizer/scripts/inbox-tidy.gs` | Nightly tidy with the "Hold" folder |
| `gmail-organizer/references/` | Click-by-click steps and filter tips |

## License

MIT. Use it, share it, change it.
