# Recipe: scheduling on YouTube and checking it in YouTube Studio

YouTube is not loaded by hand like Meta or LinkedIn: the studio uploads the video through its publish
queue. Scheduling there means the video is already on YouTube, private, with a publication time, so it
goes out even if Video Maker is closed that day.

## Schedule

1. Only with the user's explicit yes to the exact video, channel, date and time.
2. The queue item carries `metadata.publishAt` in the future (UTC; Buenos Aires is UTC−3). To change the
   time of an item that is not uploaded yet: `PATCH /publish-queue/items/<id>` with
   `{"metadata":{"publishAt":"…"}}`; it merges with the rest of the metadata.
3. Each channel's queue is paused on its own. If the channel's queue is paused, the item never goes out.
   Before resuming it, list what else waits in that channel's queue: the order to schedule one video does
   not approve the others. Resume only that channel:
   `PUT /publish-queue/settings` with `{"channelId":"@handle","paused":false}`.
4. The queue uploads right away, without waiting for the date: a future `publishAt` is sent as private
   with `publishAt`, and YouTube publishes it at that time.
5. Check with `list_publications` that the video shows as private and scheduled, with the right time.

## Check it in YouTube Studio (Chrome)

The user's Chrome has the Google accounts of every channel already signed in. YouTube Studio shows one
channel at a time.

1. Open `https://studio.youtube.com` and take a screenshot: the channel name sits under the avatar.
2. To change channel: avatar (top right) → "Switch account" ("Cambiar de cuenta") → the channel.
3. In Content › Shorts or Videos, the item shows "Scheduled" ("Programado") with its date.

Never type passwords, never add an account and never sign out. If the channel is not in the list, stop
and tell the user which channel is missing.
