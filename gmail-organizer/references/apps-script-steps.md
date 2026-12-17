# Running a script in Google Apps Script

Apps Script is Google's own free script editor. A script there runs only inside the person's own Google account: nobody else gets access, and nothing needs to be installed. Give these steps to the person the first time, one or two at a time, in your own words.

## Run a script

1. Go to **script.google.com**, signed in with the Gmail account to organize (on a computer; this does not work well on a phone).
2. Click **New project**. Click "Untitled project" at the top and give it a name, for example "Gmail survey".
3. Select all the sample code in the editor (`function myFunction() {...}`), delete it, and paste the script.
4. Only for scripts that need it (`inbox-tidy.gs`; optional for `gmail-survey.gs`): on the left, click the **+** next to **Services**, choose **Gmail API**, click **Add**.
5. Save: the disk icon, or Cmd+S (Mac) / Ctrl+S (Windows).
6. At the top, in the box next to **Debug**, choose the function to run (for example `surveyMailbox` or `previewCleanup`), then click **Run**.
7. The first time, Google asks for permission:
   - **Review permissions**, then choose the account.
   - "Google hasn't verified this app": click **Advanced**, then **Go to (project name) (unsafe)**. Google shows this for every personal script, because no company has published it. It is the person's own script, running in their own account.
   - If there are checkboxes, tick **Select all**, otherwise the script cannot work. Click **Allow** or **Continue**.
   - The list says the script can read, change and delete email. That is what Gmail scripts get from Google; the script itself only does what its code says. Offer to explain any line.
8. The **Execution log** opens at the bottom. Wait for "Execution completed". Scripts that write a report show a Doc link there: open it, select all, copy, and paste it into the chat.

If it says "Exceeded maximum execution time" or "stopped for time", just run it again: the scripts continue where they left off.

## Make a "Tidy now" link (optional, inbox-tidy only)

1. **Deploy**, **New deployment**, click the gear next to "Select type", choose **Web app**.
2. Execute as: **Me**. Who has access: **Only myself**. Click **Deploy**, allow access if asked, and copy the **Web app URL**.
3. Opening that link tidies the inbox at once. Adding `?preview=1` to the end only reports. A bookmark makes it one click.
4. After changing the code, the link keeps running the old version until you publish a new one: **Deploy**, **Manage deployments**, the pencil, Version: **New version**, **Deploy**.

## Stop or remove

- Nightly tidy: run `removeNightly`, or click the clock icon (**Triggers**) on the left and delete the trigger.
- A whole script: on script.google.com, the three dots next to the project, **Remove**.
- Take away all access: **myaccount.google.com/permissions**, choose the project, **Remove access**.
