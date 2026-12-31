# Recipe: Instagram and Facebook in the Meta Business Suite planner

The handoff gives `openUrl`: the Business Suite planner of the portfolio with the page or profile already
selected (`content_calendar?business_id=…&asset_id=…`).

## Before starting

1. Open a new tab at `openUrl` and take a screenshot: the portfolio and the account at the top must match
   the handoff `account` and `handle`. If they do not, stop and tell the user.
2. One item at a time, in date order. Loading a month takes a while: tell the user how many items are left.

## Feed post, carousel or multi-photo

1. "Create post". Tick only the network of the item (Instagram or Facebook): one item, one network.
2. Upload the files with `file_upload`, all of them, in the handoff order. Wait until the previews show.
3. Paste the caption. The editor turns typed `@` and `#` into mention menus: insert the whole text with a
   `paste` ClipboardEvent carrying `text/plain`, then check with a screenshot that it is complete, with its
   line breaks.
4. Alt text: if the handoff has one, set it in the media options of each image.
5. Turn on "Schedule" and set the date and time of `scheduledLocal` (Argentina, UTC-3). Read back the date
   and time on screen before confirming.
6. Confirm with "Schedule". Check that the card appears in the planner on that day and time.

## Story

1. "Create story", one image per story (1080×1920). Schedule each one separately with the same date and
   time rules.

## Rules

- Never "Publish now". Never touch other cards of the calendar.
- If the planner rejects a file or the time cannot be set, stop and tell the user; do not improvise.
- After confirming in the planner, call `confirm_social_scheduled`.
