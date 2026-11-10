# Connection Lost Auto Refresh

A Chrome extension that automatically detects "Connection Lost" errors on webpages and refreshes them.

## Features

- **Automatic Error Detection**: Monitors webpages for "Connection Lost" messages and related connection errors
- **Auto Refresh**: Automatically refreshes the page when an error is detected
- **Toggle Control**: Enable/disable auto-refresh from the extension popup
- **Configurable Settings**: Adjust retry delays and maximum retries
- **Manual Refresh**: Manual refresh button in the popup
- **Error Checking**: Check if the current page has a connection error

## Installation

### Method 1: Manual Installation (Development)

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable **Developer mode** (toggle in top right)
4. Click **Load unpacked**
5. Select the folder containing this extension
6. The extension will be installed and appear in your Chrome toolbar

### Method 2: Package as CRX

1. In Chrome Extensions page, click the menu icon
2. Select "Pack extension"
3. Choose the extension folder
4. The extension will be packaged as a .crx file

## Usage

### Automatic Detection
- The extension runs automatically on all websites
- When a "Connection Lost" error is detected, the page automatically refreshes
- No configuration needed for basic functionality

### Manual Control

1. Click the extension icon in your Chrome toolbar
2. Use the popup to:
   - **Enable/Disable Auto Refresh**: Toggle automatic error detection and refresh
   - **Refresh Now**: Manually refresh the current page
   - **Check for Error**: Scan the current page for connection errors

### Badge Indicator

The extension icon shows a badge to indicate its status:
- **✓ (Green)** - Auto-refresh is enabled and monitoring
- **! (Red)** - Connection Lost error detected and page is refreshing (appears for 3 seconds)
- **OFF (Gray)** - Auto-refresh is disabled

### Settings

Configure in the popup:
- **Retry Delay**: Time between refresh attempts (1000-30000 ms)
- **Max Retries**: Maximum number of refresh attempts (1-20)

### Whitelist Domains

Restrict auto-refresh to specific domains:
1. Open the extension popup
2. Enter a domain in the **Whitelist Domains** section (e.g., `mydlink.com`)
3. Click **Add**
4. The extension will now only refresh on pages from whitelisted domains
5. Leave the whitelist empty to enable refresh on all websites

**Whitelist Examples:**
- `mydlink.com` - Matches mydlink.com and all subdomains (*.mydlink.com)
- `example.com` - Matches example.com and sub.example.com
- Add multiple domains to the whitelist as needed

## Project Structure

```
Refresh/
├── manifest.json       # Chrome extension configuration
├── content.js         # Content script for error detection
├── background.js      # Background service worker for refresh logic
├── popup.html         # Extension popup UI
├── popup.js           # Popup control script
├── popup.css          # Popup styling
└── README.md          # This file
```

## How It Works

1. **Content Script** (`content.js`):
   - Runs on every webpage
   - Searches for "Connection Lost" text and patterns
   - Uses a MutationObserver to detect dynamic error messages
   - Sends a refresh message when an error is detected

2. **Background Service Worker** (`background.js`):
   - Handles messages from content scripts
   - Manages refresh configuration
   - Stores settings in Chrome storage

3. **Popup** (`popup.html`, `popup.js`, `popup.css`):
   - Provides user interface for extension control
   - Shows current status (enabled/disabled)
   - Allows manual refresh and settings adjustment

## Error Patterns Detected

The extension detects various connection loss indicators:
- "Connection Lost"
- "We are unable to reach your camera"
- "Unable to connect"
- "Connection failed"
- "Network error"
- "Connection refused"
- "Connection timeout"

## Permissions

The extension requires:
- `scripting`: To inject content scripts
- `tabs`: To reload pages
- `storage`: To persist settings
- `<all_urls>`: To run on any website

## Troubleshooting

### Extension not detecting errors
- Ensure the extension is enabled (check popup status)
- Verify the page contains the exact error text
- Check the browser console for any errors

### Refresh not working
- Ensure you're on a page where you have permission to refresh
- Check that Auto Refresh is enabled in the popup
- Some pages may have restrictions preventing automatic refresh

### Settings not saving
- Clear browser cache and reload the extension
- Ensure Chrome storage is accessible
- Try adjusting settings again

## Development

To modify the extension:

1. Make changes to any `.js`, `.html`, or `.css` files
2. Go to `chrome://extensions/`
3. Find this extension and click the refresh icon
4. Test your changes

## Future Enhancements

- [ ] Add whitelist/blacklist for specific URLs
- [ ] Display notification on successful refresh
- [ ] Add statistics on detected errors
- [ ] Support for custom error patterns
- [ ] Different refresh strategies (reload, hard refresh, navigate)

## License

MIT License - Feel free to modify and distribute

## Support

If you encounter issues or have suggestions, please report them in the project repository.
