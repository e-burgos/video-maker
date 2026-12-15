# Recipe: LinkedIn native scheduler

The handoff gives `openUrl`: the admin page of the company (method `linkedin-page`) or the profile
(method `linkedin-profile`). LinkedIn schedules up to about three months ahead.

## Schedule the post

1. Open `openUrl` in a new tab and start a post **as the page** ("Create post" in the admin view). Check
   with a screenshot that the author shown is the page, not the personal profile (unless the method is
   `linkedin-profile`).
2. Paste the text. The editor is ProseMirror: never type it. Dispatch a `paste` ClipboardEvent with a
   DataTransfer that carries `text/plain` and `text/html`, each line as `<p>…</p>` and each blank line as
   `<p></p>`. Check with a screenshot that the text is complete.
3. Attach the media with `file_upload`:
   - image post: the JPG (already 300 KB or less);
   - document post: the PDF, and type the `documentTitle` of the handoff as the document title.
4. Open the clock ("Schedule post"). The clock remembers the date of the last scheduled post: always set
   the date and the time explicitly. Pick the time from the time menu first (the open menu hides the
   "Confirm" button), then "Confirm".
5. Read back the date and time (`scheduledLocal`, Argentina) and press "Schedule".
6. Check the post in the page's scheduled posts, then call `confirm_social_scheduled`.

## First comment

LinkedIn cannot schedule the first comment. When the handoff has `firstComment` (usually the link):

1. Ask the user whether to create a one-time scheduled task that posts it about 5 minutes after the post
   goes live. Create it only with that explicit yes, one task per post.
2. The task opens the activity of the page, finds the post by its first line, checks that the comment is
   not there yet, comments as the page with the same `paste` technique, and sends a notification if
   anything fails, without improvising.
3. The Mac must be on at that time; otherwise the user pastes the comment by hand.

## Rules

- Never "Post" now. Never edit or delete other posts.
- Nothing published mentions automation or tools.
