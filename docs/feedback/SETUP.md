# Feedback form setup

The "Feedback?" link sends notes to a private Google Sheet that only Teddy can open. A small Google Apps Script, attached to that Sheet, receives each note and adds a row. The link stays hidden on the site until the script's web address is added to `feedback.js`.

This takes about 10 minutes on a computer, signed in to Teddy's Google account. Nothing here costs money.

## 1. Make the Sheet

1. Go to https://sheets.google.com and click **Blank spreadsheet**.
2. Click "Untitled spreadsheet" at the top left and name it **BCC Song Grades feedback**.
3. Do not share it. Leave it private.

## 2. Add the script

1. In the Sheet's menu, click **Extensions**, then **Apps Script**. A new tab opens with a code box that holds a few lines (`function myFunction() {}`).
2. Click in the code box, select everything (Ctrl+A on Windows, Cmd+A on a Mac), and delete it.
3. In another tab, open [`docs/feedback/feedback-apps-script.gs`](https://github.com/teddyhsieh4/BCC-Song-Grades/blob/main/docs/feedback/feedback-apps-script.gs) on GitHub and click the **Copy raw file** button (two overlapping squares, top right of the file).
4. Go back to the Apps Script tab, click in the empty code box, and paste (Ctrl+V or Cmd+V).
5. Click the **Save** button (the floppy-disk icon).

## 3. Turn it on as a web app

1. Click the blue **Deploy** button at the top right, then **New deployment**.
2. Next to "Select type", click the gear icon and choose **Web app**.
3. Fill in:
   - **Description:** Feedback form
   - **Execute as:** Me
   - **Who has access:** Anyone
4. Click **Deploy**.
5. Google asks you to authorize the script. Click **Authorize access** and pick your account.
6. You will see "Google hasn't verified this app." That warning shows for any script you write yourself. Click **Advanced**, then **Go to … (unsafe)**, then **Allow**. The script asks only to edit this one spreadsheet.
7. Copy the **Web app URL**. It starts with `https://script.google.com/macros/s/` and ends with `/exec`.

"Anyone" means the site's visitors can send notes without signing in to Google. They cannot open or read the Sheet.

## 4. Hand over the address

Send the web app address to Claude in the chat. It is not a secret and is safe to send. Claude puts it in `feedback.js` on the feedback pull request, and the link appears on the site once you merge.

To check the address yourself first, open it in a browser tab. It should show one line: "This address takes feedback notes from the BCC Song Grades site."

## 5. Try it

After the merge, open any page on the site, tap **Feedback?** at the bottom, and send a test note. A row should appear in the Sheet within a few seconds. The first note also adds the column headings.

## If the script ever changes

Paste the new code as in step 2, then click **Deploy**, **Manage deployments**, the pencil icon, set **Version** to "New version", and click **Deploy**. This keeps the same web address, so `feedback.js` does not change.

## Limits built in

- Name and note are required. Email is optional, for a reply.
- A hidden trap field and a 2-second minimum quietly drop most bot posts.
- Notes are cut at 2,000 characters, and the script takes at most 100 notes a day.
- Text that would run as a Sheets formula is stored as plain text.
