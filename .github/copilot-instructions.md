# Copilot Instructions for Connection Lost Auto Refresh

This is a Chrome extension project that detects "Connection Lost" errors on webpages and automatically refreshes them.

## Project Overview

- **Type**: Chrome Extension
- **Language**: JavaScript (HTML5)
- **Purpose**: Auto-detect connection errors and refresh webpages
- **Target Browser**: Google Chrome

## Project Structure

```
├── manifest.json       # Chrome extension manifest (v3)
├── content.js         # Content script for webpage monitoring
├── background.js      # Service worker for refresh logic
├── popup.html         # Extension popup interface
├── popup.js           # Popup interaction logic
├── popup.css          # Popup styling
└── README.md          # User documentation
```

## Key Features

- **Automatic Error Detection**: Monitors webpages for "Connection Lost" messages
- **Auto Refresh**: Automatically refreshes detected error pages
- **Whitelist Support**: Only refresh on specific domains (e.g., mydlink.com)
- **Badge Indicator**: Visual status on extension icon (✓ enabled, ! error detected, OFF disabled)
- **Toggle Control**: Enable/disable auto-refresh from popup
- **Manual Controls**: Manual refresh button and error checking
- **Configurable Settings**: Adjust retry delays and maximum retries

## Key Files and Their Purposes

- **manifest.json**: Defines extension permissions, scripts, and UI components
- **content.js**: Detects "Connection Lost" errors using DOM analysis and MutationObserver; checks whitelist
- **background.js**: Handles refresh requests, manages extension configuration, and stores whitelist
- **popup.html/js/css**: Provides user control panel for enabling/disabling auto-refresh and managing whitelist

## Development Guidelines

1. **Content Script Changes**: Modify `content.js` to add new error patterns or detection methods
2. **UI Changes**: Update `popup.html`, `popup.css`, and `popup.js` for the popup interface
3. **Whitelist Management**: Update `background.js` and `popup.js` for domain filtering logic
4. **Permissions**: Update `manifest.json` if new capabilities are needed
5. **Testing**: Use `chrome://extensions/` to load and test the extension

## Testing Checklist

- [ ] Extension loads without errors in `chrome://extensions/`
- [ ] Error detection works on test pages
- [ ] Popup UI displays correctly
- [ ] Settings save and persist
- [ ] Manual refresh button works
- [ ] Toggle enable/disable works
- [ ] Whitelist domains can be added/removed
- [ ] Extension only refreshes on whitelisted domains (when whitelist is set)

## Common Tasks

- Add new error patterns: Edit error patterns array in `content.js`
- Change UI layout: Modify `popup.html` and adjust `popup.css`
- Adjust refresh timing: Update `retryDelay` and `maxRetries` defaults in `background.js`
- Add domains to whitelist: Update whitelist via popup UI or modify storage in `background.js`
- Test with real error: Navigate to a page showing "Connection Lost" error

## Notes

- Uses Manifest V3 (Chrome's latest extension format)
- No external dependencies - pure JavaScript
- Works across specified whitelisted websites
- Settings and whitelist stored in Chrome's local storage
- Whitelist supports exact domain matches and subdomains
