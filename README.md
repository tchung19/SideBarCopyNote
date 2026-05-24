# QuickCopy Notes

A Chrome extension that lives in the side panel — store your frequently used text and copy it with a single click.

No accounts. No cloud sync. Your data stays in your browser.

## Features

- **Click to Copy** — tap any note to instantly copy its value to your clipboard
- **Side Panel** — always accessible without blocking your current page
- **Add / Edit / Delete** — manage your notes with a clean modal UI
- **Drag to Reorder** — arrange notes in the order that works for you
- **Search** — quickly filter through your notes
- **Persistent Storage** — notes are saved locally via `chrome.storage`
- **Privacy First** — zero data collection, everything stays on your device

## Install

1. Clone or download this repo
2. Open Chrome → go to `chrome://extensions/`
3. Enable **Developer mode** (top-right toggle)
4. Click **Load unpacked** → select this project folder
5. Click the extension icon in the toolbar — the side panel opens with your notes

## Usage

| Action | How |
|--------|-----|
| **Copy** | Click anywhere on a note card |
| **Add** | Tap the **+** button (bottom-right) |
| **Edit** | Hover a note → click the ✏️ icon |
| **Delete** | Hover a note → click the 🗑️ icon |
| **Reorder** | Hover a note → drag the ⠿ handle |
| **Search** | Type in the search bar at the top |

## Tech Stack

- **Manifest V3** — Chrome's latest extension platform
- **Side Panel API** — native Chrome side panel integration
- **Vanilla JS/CSS/HTML** — zero dependencies
- **chrome.storage** — local persistence

## Project Structure

```
SideBarCopyNote/
├── manifest.json      # Extension configuration
├── background.js      # Service worker (opens side panel)
├── sidepanel.html     # Side panel UI
├── sidepanel.css      # Styles (dark theme)
├── sidepanel.js       # App logic (CRUD, copy, drag, search)
└── icons/             # Extension icons (16, 48, 128px)
```

## License

MIT
