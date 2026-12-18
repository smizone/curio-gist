# Curio 2.2 — Gist & Personal Knowledge Companion

**Don't just browse. Connect the dots.**

Curio combines a personal knowledge library with **Gist**, a one-click, privacy-first page summarizer.

## Why I built Curio

- I often find myself opening multiple browser tabs, bookmarking interesting articles and saving ideas that I rarely revisit. Sometimes, all I need is a quick understanding of an article before deciding whether it deserves a deeper read.
- I wanted to build something that I would genuinely use in my everyday life.
- Curio brings together two things I wanted in a single browser extension: a quicker way to understand information and a better way to retain, organise and rediscover it. 
- This project is also part of my hands-on journey into AI-assisted software development.

## What's included

### Gist — TL;DR for any page
- Opens when you click the Curio toolbar icon, or press **Alt + Shift + G**.
- Extracts readable page content only after that user action; it does not run a content script on every site.
- If you have selected at least 300 characters, it summarizes that selection instead of the whole page.
- **Offline mode** Offline mode works without an AI model on supported pages with sufficient readable text: it ranks the page's own sentences using term frequency and a modest early-position boost, removes near-duplicates, and returns the selected sentences in reading order.
- **On-device AI** is used when Chrome exposes the built-in `Summarizer` API. The modes are Short (`tl;dr` / short), Key points (`key-points` / medium), and Detailed (`key-points` / long). If Chrome says the model is downloadable, Gist offers a button to start the download.
- Any summary point can be clicked to locate the closest matching passage on the page, scroll to it, and highlight it briefly.
- Shows original versus Gist reading time, an engine label, and a Copy Gist action.
- Protected Chrome pages and pages with too little readable text show a clear explanation.

### Curio — Personal knowledge companion
- One-click capture of a page, selected text and a personal note.
- Library search, local keyword-based categorization and thematic clustering.
- Favorites, Collections, Reading Queue and Curiosity Planner.
- Serendipity suggestions, One Idea to Explore, weekly curiosity note and Knowledge Constellation.
- JSON backup export/import.

## Privacy and permissions

The manifest requests **only `activeTab` and `scripting`**. Gist does not make network requests, use analytics, or save page text or summaries. Gist does not send page content to external summarisation services. Chrome may download its optional on-device model. Page extraction happens only after the user opens the toolbar action or invokes the keyboard shortcut. The extension does not register an always-on content script.

Curio's personal library is stored locally in the extension's own `localStorage`. This is separate from Gist's transient page text; Gist does not persist the page content.

The optional Chrome Summarizer API is on-device. Availability depends on the Chrome version, platform and model support. If it is unavailable, offline mode remains usable.

## Install in Chrome

1. **Back up your existing 2.1 library first.** Open the old Curiosity Collector dashboard and choose **Export library**. Keep the JSON file safe.
2. Unzip this package.
3. In Chrome, open `chrome://extensions`.
4. Turn on **Developer mode**.
5. Choose **Load unpacked** and select the `curio` folder inside the unzipped package.
6. Pin **Curio** to the toolbar.
7. Open Curio's dashboard and choose **Import backup** to bring in your 2.1 discoveries, collections and planner tasks.

The new version uses browser-local storage rather than `chrome.storage`, so the old data must be exported from 2.1 and imported into 2.2. Do not uninstall the old extension until the backup is safely imported.

## Use Gist

Install in Chrome

- Download the latest release or clone this repository.
- Extract the downloaded ZIP file, if applicable.
- Open chrome://extensions in Chrome.
- Enable Developer mode.
- Click Load unpacked.
- Select the folder containing manifest.json.
- Pin Curio to the Chrome toolbar.

## Files

- `manifest.json` — Manifest V3 configuration and minimal permissions.
- `popup.html`, `popup.css`, `popup.js` — Gist and quick-capture interface.
- `lib.js` — offline extractive summarizer and text utilities.
- `page.js` — on-demand page extraction and source highlighting, injected only after user action.
- `dashboard.html`, `dashboard.js`, `styles.css` — Curio library and knowledge dashboard.

## Important implementation notes

- Offline summaries are extractive, not generative: each point is a sentence selected from the source page.
- The built-in Summarizer API is browser-provided and may not be enabled or available on every Chrome installation. Gist falls back to offline mode on errors.
- No browser-wide content script is installed. The popup injects `page.js` into the active tab only when opened.
- Chrome blocks extension access to internal pages such as `chrome://` settings and the Chrome Web Store; those pages cannot be summarized.

## Author

- I am a technology and engineering leader exploring AI, software development and the intersection of technology and personal productivity.
- Curio is a personal learning project built around a problem I experience in my everyday life.
- Feedback, ideas and suggestions are welcome.
