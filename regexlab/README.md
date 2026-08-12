# RegexLab: Regex Builder, Tester & Pattern Library

Build, test, and debug regular expressions in real-time — right in Chrome's side panel. Includes a pattern library with 24+ common patterns, code generator for 8 languages, capture group visualizer, and comprehensive cheatsheet. 100% private, zero cloud dependencies.

## Features

### 🔧 Real-Time Regex Testing
- Live match highlighting as you type
- Detailed match results with positions
- Capture group visualization (numbered and named)
- Replace mode with backreference support ($1, $2, etc.)
- Flag quick-toggle bar (g, i, m, s, u, d)
- Handles edge cases: empty matches, overlapping, 10K+ match limit

### 📚 Pattern Library (24+ Built-in)
- **Validation**: Email, phone, credit card, SSN, strong password
- **Network**: IPv4, IPv6, MAC address
- **DateTime**: ISO date, US date, 24-hour time
- **Web**: Hex color, CSS class, HTML tag, URL slug
- **Data**: JSON key, Markdown link, blank lines, log levels
- **Code**: JS import, function definition
- **Identifiers**: UUID v4, semantic version
- Save your own custom patterns with name, category, and description
- Search and filter by category

### 💻 Code Generator (8 Languages)
- JavaScript, Python, Go, Java, PHP, Ruby, Rust, C#
- Operations: Match/Find All, Replace, Validate, Extract Groups, Split
- One-click copy generated code
- Idiomatic code for each language (e.g., `re.compile()` for Python, `regexp.MustCompile()` for Go)

### 📖 Searchable Reference / Cheatsheet
- Character classes, quantifiers, anchors
- Groups & references (capture, non-capture, named, backrefs)
- Flags explained
- Special characters and escape sequences
- Replacement tokens ($1, $&, etc.)

### 🔒 Privacy-First
- 100% runs locally in your browser
- No data sent anywhere, ever
- No API keys, no accounts
- All storage is local Chrome storage

### 🎨 Design
- Side panel UI — stays open while you browse
- Full dark mode (system-aware)
- Keyboard shortcuts
- Context menu integration (right-click → test/build regex)
- Accessible: ARIA labels, focus indicators, reduced-motion support

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+Shift+R` | Open RegexLab side panel |
| `Alt+Shift+R` | Test selected text with current regex |

## Installation

### From Chrome Web Store
1. Visit the Chrome Web Store listing
2. Click "Add to Chrome"

### Manual / Developer Install
1. Download or clone this repository
2. Open `chrome://extensions/` in Chrome
3. Enable "Developer mode" (top right)
4. Click "Load unpacked" and select the `regexlab/` directory
5. Click the RegexLab icon in the toolbar or press `Ctrl+Shift+R`

## Usage

1. **Enter a regex pattern** in the input field (between the `/` delimiters)
2. **Toggle flags** using the quick bar (g, i, m, s, u, d)
3. **Enter test text** or load a sample
4. **View matches** highlighted in real-time with positions and groups
5. **Use the Replace tab** to preview replacements with backreferences
6. **Browse the Library** for 24+ pre-built patterns or save your own
7. **Generate code** in your preferred language with one click
8. **Reference the cheatsheet** for syntax help

## Privacy

RegexLab does not collect, transmit, or store any data externally. All data (patterns, history, settings) is stored locally using Chrome's `chrome.storage.local` API. See [PRIVACY.md](PRIVACY.md) for details.

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for release history.

## License

MIT License. See LICENSE for details.
