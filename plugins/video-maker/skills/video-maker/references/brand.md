# Brand manifest (brand.json) reference

Generated from libs/motion-graphics/src/brand/brand-manifest.ts — do not edit by hand; run `pnpm nx run plugin-references:plugin-references`.

Machine-readable schema: `schemas/brand.schema.json`.

| Field | Type | Required | Allowed values | Default | Applies to | Description |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | string (pattern ^[a-z][a-z0-9-]*$) | yes |  |  |  |  |
| `name` | string | yes |  |  |  |  |
| `spokenName` | string | yes |  |  |  | How the voice must write the brand name to pronounce it right |
| `tagline` | string | yes |  |  |  |  |
| `taglineAccent` | string | no |  |  |  |  |
| `url` | string | no |  |  |  |  |
| `logo` | string | yes |  |  |  |  |
| `isotipo` | string | no |  |  |  |  |
| `css` | string | no |  |  |  |  |
| `palette` | object | no |  |  |  |  |
| `palette.background` | string (pattern ^#[0-9a-fA-F]{6}$) | yes |  |  |  |  |
| `palette.accent` | string (pattern ^#[0-9a-fA-F]{6}$) | yes |  |  |  |  |
| `palette.accent2` | string (pattern ^#[0-9a-fA-F]{6}$) | yes |  |  |  |  |
| `palette.text` | string (pattern ^#[0-9a-fA-F]{6}$) | yes |  |  |  |  |
| `palette.highlight` | string (pattern ^#[0-9a-fA-F]{6}$) | no |  |  |  | Highlight color for walkthrough boxes, clicks and accent words; defaults to accent2 |
| `palette.cta` | string (pattern ^#[0-9a-fA-F]{6}$) | no |  |  |  | Background of the call-to-action button; defaults to the accent gradient |
| `palette.progress` | string (pattern ^#[0-9a-fA-F]{6}$) | no |  |  |  | Color of the progress bar; defaults to the accent gradient |
| `palette.danger` | string (pattern ^#[0-9a-fA-F]{6}$) | no |  |  |  | Color for errors and the bad side of comparisons |
| `tokens` | record<string, string> | no |  |  |  |  |
| `typography` | object | no |  |  |  |  |
| `typography.display` | string | yes |  |  |  |  |
| `typography.body` | string | yes |  |  |  |  |
| `typography.mono` | string | no |  |  |  |  |
| `producerModel` | string | no |  |  |  | Model alias the studio producer uses for videos of this brand (for example opus); a model picked in the turn wins |
| `fonts` | object[] (minItems 1) | yes |  |  |  |  |
| `fonts[].family` | string | yes |  |  |  |  |
| `fonts[].file` | string | yes |  |  |  |  |
| `fonts[].weight` | string | no |  |  |  |  |
| `fonts[].unicodeRange` | string | no |  |  |  |  |
| `devices` | record<string, object> | yes |  |  |  |  |
| `devices.*.name` | string | yes |  |  |  |  |
| `devices.*.image` | string | yes |  |  |  |  |
| `devices.*.kind` | enum | yes | `counter`, `box`, `screen` |  |  |  |
| `devices.*.screen` | object | no |  |  |  |  |
| `devices.*.screen.polygon` | any[] (minItems 2, maxItems 2)[] (minItems 4, maxItems 4) | yes |  |  |  |  |
| `devices.*.screen.skew` | number | no |  |  |  |  |
| `devices.*.screen.rotate` | number | no |  |  |  |  |
| `devices.*.screen.aspect` | number | no |  |  |  |  |
| `devices.*.retired` | boolean | no |  |  |  |  |
| `devices.*.plate` | boolean | no |  |  |  |  |
| `devices.*.spokenName` | string | no |  |  |  |  |
| `images` | record<string, string \| object> | yes |  |  |  |  |
| `images.*.file` | string | yes |  |  |  |  |
| `images.*.caption` | string | yes |  |  |  |  |
| `music` | object[] | yes |  |  |  |  |
| `music[].id` | string | yes |  |  |  |  |
| `music[].file` | string | yes |  |  |  |  |
| `music[].credit` | string | yes |  |  |  |  |
| `music[].bpm` | number | yes |  |  |  |  |
| `music[].mood` | string | yes |  |  |  |  |
| `music[].drop` | number (min 0) | no |  |  |  |  |
| `music[].videoTypes` | enum[] (minItems 1) | no | `tutorial`, `product`, `vertical`, `institutional` |  |  |  |
| `bumpers` | object | no |  |  |  |  |
| `bumpers.backgrounds` | enum[] (minItems 1) | no | `solid`, `gradient`, `noise`, `shapes`, `glow` |  |  | Animated backgrounds the intro and outro rotate between |
| `bumpers.reveals` | enum[] (minItems 1) | no | `fade`, `zoom`, `slide-up`, `wipe`, `blur-in`, `pop` |  |  | Logo reveals the intro and outro rotate between |
| `bumpers.outroCaption` | string (maxLength 60) | no |  |  |  | Text typed under the outro logo; defaults to the brand url |
| `musicFrom` | string (pattern ^[a-z][a-z0-9-]*$) | no |  |  |  | Brand whose music bank this brand also uses; only a sub-brand of the same owner, never the bank of an unrelated company |
| `voice` | object | yes |  |  |  |  |
| `voice.id` | string | yes |  |  |  |  |
| `voice.lengthScale` | number (min 0.7, max 1.4) | yes |  |  |  |  |
| `publish` | object | no |  |  |  | Where the brand videos are published |
| `publish.youtube` | object | no |  |  |  |  |
| `publish.youtube.channel` | string | yes |  |  |  | YouTube channel the brand videos publish to: the channel id (UC…) or the handle (@…) |
| `publish.youtube.descriptionFooter` | string (maxLength 1000) | no |  |  |  | Text appended once to every YouTube description of the brand (signature, landing links) |
| `publish.youtube.tags` | string (maxLength 40)[] (maxItems 10) | no |  |  |  | Tags added first to every YouTube draft of the brand |
| `social` | object | no |  |  |  | Rules for the social pieces of the brand |
| `social.closingOffer` | string (maxLength 80) | no |  |  |  | Offer the social pieces may name only in the closing slide and at the end of the caption, never a price or a discount amount (for example "Primer mes gratis") |
| `social.closingContact` | string (maxLength 120) | no |  |  |  | How the audience reaches the brand, written as it goes in the closing slide and at the end of the caption (for example "WhatsApp 11 3802-5216 · displayads.com.ar") |
| `social.planLabel` | string (maxLength 80) | no |  |  |  | Name of the brand in the sales plan (the "ml" value of its pieces, for example "IA Gestión · Webs") |
| `social.slogan` | string (maxLength 120) | no |  |  |  | Brand slogan for the social pieces |
| `social.whatsapp` | object | no |  |  |  | WhatsApp number as written and its wa.me link |
| `social.whatsapp.number` | string (maxLength 40) | yes |  |  |  |  |
| `social.whatsapp.link` | string (maxLength 200) | yes |  |  |  |  |
| `social.website` | string (maxLength 200) | no |  |  |  | Website of the brand |
| `social.publishFrom` | string (pattern ^\d{4}-\d{2}-\d{2}$) | no |  |  |  | Day (YYYY-MM-DD) the brand starts publishing; earlier weeks do not count for the weekly targets |
| `social.crossPost` | object[] | no |  |  |  | Every item planned on "from" is also planned on "to" at the same time (for example Instagram to Facebook) |
| `social.crossPost[].from` | enum | yes | `instagram`, `facebook`, `linkedin`, `whatsapp`, `google-business`, `youtube` |  |  |  |
| `social.crossPost[].to` | enum | yes | `instagram`, `facebook`, `linkedin`, `whatsapp`, `google-business`, `youtube` |  |  |  |
| `social.weeklyTargets` | object[] | no |  |  |  | Posts per week the brand aims for on each network |
| `social.weeklyTargets[].network` | enum | yes | `instagram`, `facebook`, `linkedin`, `whatsapp`, `google-business`, `youtube` |  |  |  |
| `social.weeklyTargets[].count` | integer (min 0, max 50) | yes |  |  |  |  |
| `social.weeklyTargets[].videos` | integer (min 0, max 50) | no |  |  |  |  |
| `social.weeklyTargets[].formats` | string (maxLength 40)[] | no |  |  |  |  |
| `social.rules` | object | no |  |  |  |  |
| `social.rules.never` | string (maxLength 120)[] | no |  |  |  | Words or phrases the pieces never use; a piece that says one gets a warning |
| `social.rules.noPromise` | string (maxLength 160)[] | no |  |  |  | Things the pieces never promise |
| `social.rules.notes` | string (maxLength 300)[] | no |  |  |  | Other rules of the brand for its pieces |
| `social.reels` | object | no |  |  |  | How the brand reels are made |
| `social.reels.maxSeconds` | integer (max 600) | no |  |  |  |  |
| `social.reels.structure` | string (maxLength 80)[] | no |  |  |  |  |
| `social.reels.voice` | string (maxLength 120) | no |  |  |  |  |
| `social.reels.visuals` | string (maxLength 200) | no |  |  |  |  |
| `social.utm` | object | no |  |  |  | UTM tags for the links of the brand pieces |
| `social.utm.medium` | string (maxLength 60) | yes |  |  |  |  |
| `social.utm.campaign` | string (maxLength 80) | no |  |  |  |  |
| `social.utm.content` | string (maxLength 80) | no |  |  |  |  |
