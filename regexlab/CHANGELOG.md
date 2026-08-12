# Changelog — RegexLab

## [1.0.0] — 2026-08-08

### Added
- Real-time regex testing with live match highlighting
- Capture group visualization (numbered and named groups)
- Replace mode with backreference preview ($1, $2, $&, etc.)
- Flag quick-toggle bar (g, i, m, s, u, d)
- Pattern library with 24+ built-in patterns across 7 categories
  - Validation: email, phone, credit card, SSN, strong password
  - Network: IPv4, IPv6, MAC address
  - DateTime: ISO date, US date, 24-hour time
  - Web: hex color, CSS class, HTML tag, URL slug
  - Data: JSON key, Markdown link, blank lines, log levels
  - Code: JS import, function definition
  - Identifiers: UUID v4, semantic version
- Save custom patterns with name, category, and description
- Code generator for 8 languages: JavaScript, Python, Go, Java, PHP, Ruby, Rust, C#
  - Operations: Match/Find All, Replace, Validate, Extract Groups, Split
- Searchable regex reference / cheatsheet
  - Character classes, quantifiers, anchors, groups, flags, special characters, replacement tokens
- Pattern history with timestamps (configurable max items)
- Context menu integration: "Test with RegexLab" and "Build regex from selection"
- Keyboard shortcuts: Ctrl+Shift+R (open), Alt+Shift+R (test selection)
- Side panel UI for persistent workspace
- Full dark mode (system-aware + manual toggle)
- Settings: theme, font size, default flags, max history, live mode, line wrapping
- Onboarding page with feature overview and permission explanations
- Engagement tracker (100% local, no external calls)
- ARIA labels, focus indicators, prefers-reduced-motion support
- Color-blind safe match indicators (underlines + background, never color-only)
- Sample text loader with 3 varied examples
- One-click copy for matches, patterns, and generated code
- Privacy policy (zero data collection, zero network requests)
