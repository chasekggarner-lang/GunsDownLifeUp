# Editing the GDLU site

Open the top-level [index.html](index.html) with Live Server in VS Code. This version runs as plain HTML, CSS and JavaScript. The seven pages share [styles.css](styles.css), [site.js](site.js) and [animations.js](animations.js). Motion is bundled in `assets/motion.js`. No package installation or build step is needed.

## Where to edit

| Location | What to change | Kokonut UI reference |
| --- | --- | --- |
| Every header | Edit the 16 links and search keywords in `destinations` in [search.js](search.js). Style the search dialog in [search.css](search.css). Open it with the magnifier, ⌘K or Ctrl+K. | [Command Palette](https://kokonutui.com/docs/navigation/action-search-bar) |
| Navigation, buttons and section headings | [components.js](components.js) and [components.css](components.css) control the active underline, sliding labels, marker strokes, animated numbers and dot pattern on the lime banners. Use `pen-line`, `pen-wash` or `pen-loop` on a short phrase. | [Marker Text](https://kokonutui.com/docs/texts/marker-text), [Slide Text Button](https://kokonutui.com/docs/buttons/slide-text-button), [Halftone Background](https://kokonutui.com/docs/backgrounds/halftone-background) |
| [Home](index.html#mission) · Our mission | The first image and credit come from the page. Edit the photo list, captions and links in [deck.js](deck.js). Adjust the stack in [deck.css](deck.css). | [Throw Deck](https://kokonutui.com/docs/cards/card-stack) |
| [Partners](index.html#partners) | The stage photograph, archived poster and musical link are in the homepage Partners section. Both images use the shared photo viewer. | GDLU partner spotlight |
| [About Us](about.html#history) · Our roots | Each milestone has a matching year link and section ID. The `timeline` function in [components.js](components.js) follows the reader's position. | [Scroll Index](https://kokonutui.com/docs/navigation/scroll-index) |
| [Our Work](work.html#future) · Eight-week youth workshop | Edit the four pairs of `dt` and `dd` elements. Keep the separator in “Weeks 1–2 · Discover” so `workshop` can split the time period and tab title. | [Swipe Tabs](https://kokonutui.com/docs/navigation/smooth-tab) |
| [Impact](impact.html) · Reports and figures | Keep each figure and report link in the page. Update the matching context notes passed to `sources` near the end of [components.js](components.js). | [AI Sources](https://kokonutui.com/docs/ai/ai-sources) |
| [Events](events.html#gathering) · Family support | [schedule.js](schedule.js) calculates three upcoming third Wednesdays, 6–8 PM New York time. Adjust the rule, calendar text and page together if the schedule changes. [schedule.css](schedule.css) styles the picker. Dates are tentative. Downloading a calendar reminder does not register a visitor. | Custom date picker for GDLU |
| [Home](index.html) and [Media](media.html) · Videos | The featured video appears beside the opening slide controls, on slide two and first in both video lists. Edit the video links and previews in both pages and the video titles in [site.js](site.js). On small screens all three videos appear by default. The Swipe view button switches to the carousel with arrow controls. | [Momentum Rail](https://kokonutui.com/docs/cards/carousel-cards) |
| [Media](media.html#gallery) · Community gallery | Edit images and descriptions in the page. [gallery.js](gallery.js) maps filenames to short labels. [gallery.css](gallery.css) styles the enlarged photos and thumbnail strip. | [Lightbox Grid](https://kokonutui.com/docs/cards/lightbox-grid) |
| [Get Involved](involved.html#contact) and [Events](events.html#gathering) | Edit the email and phone links in the page. The `copyActions` function in [components.js](components.js) contains the full address for copying and shows a confirmation on success. | [Promise Toast](https://kokonutui.com/docs/feedback/promise-toast) |

The site adapts selected code and interaction patterns from [Kokonut UI](https://kokonutui.com/docs) to the existing site. Keep the [MIT notice](assets/kokonut-ui-license.txt) with the project. Search runs in the browser and uses only the destinations listed in the file.
