import type { MotionSceneKind } from '../storyboard/motion-storyboard.schema';

export const SCENE_GUIDE: Record<MotionSceneKind, string> = {
  hook: 'Opening scene that states the pain or the question in one or two big headline lines, optionally with a screen that goes dark.',
  problem: 'Two to four icon+label pains, struck out one by one when strike is true; use it right after the hook.',
  'brand-reveal': 'Reveals the brand name and tagline; use anchor "drop" when the music has a drop. Once per video.',
  feature: 'A benefit with a headline, optional text, up to five bullets or chips and an optional visual (image, device, icon, countdown, timer, or a real 3D object: object3d card, box, phone, screen or coin with any image).',
  'remote-update': 'Shows a campaign being published from the phone and updating several screens; pairs a campaign badge with before/after screens.',
  schedule: 'A day/hour timeline with colored blocks for rules by time and day.',
  dashboard: 'A live status board with rows of screens, a counter and an optional alert on one row.',
  'ai-generate': 'The AI writes a prompt and produces a promo or an image result.',
  context: 'Context signals (weather, holidays) as chips plus an optional radar of nearby competitors.',
  suggestion: 'An AI suggestion card with an accented phrase and an action button that flips to done.',
  product: 'Presents one product or device by name with text, specs and a visual, usually a brand device with screen states.',
  gallery: 'Two to four real photos with an optional caption; use the brief images or brand images.',
  step: 'One numbered step of a how-to with a headline, optional chips and a phone, tablet or tv visual with screen states.',
  connections: 'Wiring diagram of a brand device linked to tv, router, power or phone.',
  'ui-walkthrough':
    'Explains a real interface: a capture from the brief images inside a browser, phone or no frame, with 1 to 8 steps run in order (move, click, type, highlight, callout, zoom). Coordinates x,y are fractions 0-1 of the capture (0,0 top-left); type, highlight and zoom boxes add w,h and must stay inside it (x+w<=1, y+h<=1); type and callout need text; anchor each step to a word the scene voice says with cue. The studio moves the camera by itself: when the scene has no zoom step it zooms into each step as it happens (box or point, callouts keep their size) and pans between them, so do not add zoom steps unless you want a different framing; a wide thin banner (a notice across the page) gets its own highlight step and the camera zooms into where its text starts (autoZoom false keeps the full capture). A zoom step holds until the next zoom or the end of the scene and turns the automatic camera off: put it before the steps it frames and keep those steps inside its box; never zoom into prices. When the brief lists measured boxes for the capture, point at them with box (the name) instead of x,y,w,h: move, click and callout go to the box center, type, highlight and zoom cover it. Give a scene minSec when it carries several steps so they are not crammed.',
  'do-dont': 'Two columns, what to avoid and what to do, with up to three items each.',
  cta: 'Closing call to action with the tagline, a button and optionally the url. Always the last scene.',
  world3d:
    'A real 3D world filmed by a moving camera: a set (cafe, store, office, studio, butcher, shop window, checkout, another branch, a developer desk at night, a dev team room with a dashboard wall) with light and shadows, one to three objects whose screens play live content (a menu that changes by the clock, a day schedule, a promo, a status list, a chalkboard being erased, a group chat, a promo being published, an AI building a promo, a price board whose price changes, a phone editing a price, a before and after of the old board and the screen, a code editor typing highlighted code, a terminal running commands and green tests, an AI agent running its steps until it opens a pull request, a pull request diff that is approved and merged, a CI pipeline whose stages turn from amber to green), printed price cards reprinted one over the other, a chalkboard that flips into a tv, a tour of separate branches whose screens update one by one, screens that stay off or turn on, the Easy Pro plugged into the HDMI of a tv, optional people doing an action, and a flat headline with its accent on top. The first object is the one the camera looks at.',
};
