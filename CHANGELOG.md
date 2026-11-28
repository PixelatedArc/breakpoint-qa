# Changelog

## 1.0.0 (first release)

Built from the earlier Webflow QA Agent scanner (version 1, command line plus a Claude Code skill), turned into a standalone desktop app.

**New**
- Desktop app for Windows, macOS and Linux, with an animated interface, live scan progress and first-run setup.
- Built-in review that works offline: removes common false alarms, writes the client summary, drafts the message to the site owner and suggests a price tier. No AI or account needed.
- Optional AI review with the user's own Anthropic API key, stored encrypted.
- Safari engine (WebKit) testing at desktop and iPhone sizes, with "Safari only" findings.
- Mobile menu test: opens, links reachable, closes.
- Cookie banners and pop-ups cleared before testing (OneTrust, Cookiebot, Finsweet, CookieYes and more, plus generic banners).
- Password-protected Webflow staging sites.
- Automated WCAG 2.1 AA accessibility checks (axe-core).
- Before/after comparison with a "Fixed / Still open / New" report section.
- Batch scans, scheduled monitors with notifications, and brand profiles (white label).
- Redesigned report with brand colour, logo and score ring.
- Release pipeline: CI tests, installers built on tag, automatic updates, code-signing ready.

**Changed**
- Personal branding moved out of the code into brand profiles in the app.
- Works on macOS and Linux as well as Windows. Falls back to a downloaded Chromium when Chrome and Edge are both missing.
- Settings and reports live in the user's own folders instead of the program folder.
