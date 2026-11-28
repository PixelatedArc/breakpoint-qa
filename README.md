# Breakpoint QA

A desktop app that checks a live website at every screen size in real browsers and writes a client-ready bug report (HTML and PDF). Built for Webflow sites, and it works on any public website.

It runs entirely on your computer. You don't need an account, a server or an AI subscription. An Anthropic API key is optional and adds an extra AI review of the screenshots.

> **Private repository.** The code and installers are for the owner and invited collaborators only. See [Sharing it later](#sharing-it-later) for what changes if the repository is made public.

![New scan screen](docs/screenshots/scan.png)

---

## User guide

Everything in the app, what each part does, and how to get the most out of it.

**Getting started**
1. [Install the app](#1-install-the-app)
2. [First run: set up your brand](#2-first-run-set-up-your-brand)
3. [Run your first scan](#3-run-your-first-scan)

**The screens**
- [New scan](#new-scan): scan one site, see live progress and the result
- [Scan options](#scan-options): what each switch does
- [The result and the report](#the-result-and-the-report): the score, the issues, the message and the quote
- [Batch scan](#batch-scan): scan a list of sites
- [Reports](#reports): every past scan
- [Before / after](#before--after): proof of work after a fix
- [Monitors](#monitors): scheduled re-scans for retainer clients
- [Brands](#brands): your name, logo and prices on the report
- [Settings](#settings): AI review, browsers, defaults and the app

**Going further**
- [Getting the best results](#getting-the-best-results)
- [A workflow for winning and keeping clients](#a-workflow-for-winning-and-keeping-clients)
- [Understanding the findings](#understanding-the-findings)
- [Editing a report by hand](#editing-a-report-by-hand)
- [Troubleshooting](#troubleshooting)
- [What it does not check](#what-it-does-not-check)

---

### 1. Install the app

1. Open the repository's **Releases** page on GitHub (you must be signed in with access to the private repository). Download the installer for your system:
   - Windows: `Breakpoint-QA-Setup-<version>.exe`
   - macOS: `Breakpoint-QA-<version>-arm64.dmg` (Apple silicon) or `-x64.dmg` (Intel)
   - Linux: `Breakpoint-QA-<version>.AppImage`

   You can also build the installer yourself: see [For developers](#for-developers).
2. Run it. The installers are not code-signed yet, so the operating system warns you first:
   - **Windows** shows "Windows protected your PC". Click **More info**, then **Run anyway**.
   - **macOS** may say the app can't be opened. Right-click the app, choose **Open**, then **Open** again.
3. **You need** Google Chrome or Microsoft Edge on the computer. If you have neither, the app can download Chromium for you (Settings > Browsers).

### 2. First run: set up your brand

On first launch a short setup asks whose name goes on the reports: your name or studio, a tagline, the text and link for the closing "Want these fixed?" box, and an accent colour. Click **Skip** to keep reports unbranded. You can change all of this later under [Brands](#brands), including adding a logo and price tiers.

### 3. Run your first scan

Paste a site address on the **New scan** screen (for example `client-site.com`) and click **Run scan**. A 5-page scan usually takes 1 to 3 minutes. When it finishes, the result appears on the same screen and the report is saved to your reports folder.

---

### New scan

The home screen. Paste an address in the bar at the top and press **Run scan** (or Enter).

While it runs, the **live panel** shows:
- the percentage done and the current step (finding pages, scanning in Chrome, scanning in Safari's engine, checking links, reviewing, building the report)
- a row of screen frames, one per screen size, that light up as each size is tested
- a grid of pages × screen sizes that fills in
- a live log

**Stop** cancels the scan. A small card in the sidebar shows progress while you work elsewhere in the app.

Below the bar, open **Password-protected site or compare with the last scan** for two extra options:
- **Site password:** for Webflow sites behind a site password (staging or pre-launch). It is used for this scan only and never saved.
- **Compare with the last scan of the same site:** adds a before/after section to the new report automatically.

### Scan options

The switches above each scan. They remember your last choice. Defaults are set in [Settings](#settings).

| Option | What it does | When to turn it off |
|---|---|---|
| **Pages** (− / +) | How many pages to scan, from 1 to 50. The scan starts at the address you give and follows links from it, taking one page per folder (one blog post stands in for the whole blog). | Use 1 to 3 for a quick look; 5 to 10 for a full audit. |
| **Broken links** | Checks every link on the scanned pages (up to 280). Broken links to your own site are confirmed in a real browser before they are reported. | For a faster scan. |
| **Safari engine** | Repeats the scan in WebKit, the engine used by Safari and every iPhone browser, at desktop and iPhone sizes. Problems that appear only there are marked **Safari only**. Needs a one-time 60 MB download. | Off by default. Turn it on for any site with many mobile visitors. |
| **Clear cookie banners** | Clicks the site's own "Accept" or "Close" button on cookie banners and newsletter pop-ups before testing, like a visitor would, so they don't cover the screenshots. Works with OneTrust, Cookiebot, Finsweet, CookieYes and most other banners. | When the banner itself is what you want to show. |
| **Mobile menu** | At phone sizes, taps the menu button and checks that the menu opens, that every link can be reached, and that it closes again. A screenshot of the open menu goes in the report. | Rarely. |
| **Accessibility** | Runs automated WCAG 2.1 AA rules (axe-core): colour contrast, link and button names, heading order and more. | For a shorter report focused on layout. |
| **PDF** | Also saves `report.pdf`. | When you only need the HTML. |
| **Brand** (drop-down) | Which brand profile appears on this report. | — |

### The result and the report

When a scan finishes you see:

- **QA score** (0 to 100): starts at 100 and loses 12 points per high-priority issue (up to 60), 5 per medium (up to 25) and 1 per low (up to 15). 90+ is Excellent, 75+ Good, 55+ Needs work, below that Poor. It's a quick guide, not an industry standard.
- **High / Medium / Low counts.** High means visitors are clearly affected, such as sideways scrolling, a broken mobile menu or broken links. Medium means real but less severe. Low means polish.
- **Summary:** two plain-language paragraphs for the site owner. They open with what works and then cover the most important problems.
- **Top issues:** each with the screen sizes it affects.
- **Message to the site owner:** a short draft under 90 words, with no links or contact details, so it's safe to paste into Fiverr or any platform. Click **Copy**.
- **Suggested quote:** appears when your brand has price tiers. It picks the tier from the number of high and medium issues.
- **Buttons:**
  - **Open report:** opens it inside the app
  - **PDF**
  - the folder icon: opens the report folder
  - **Re-scan & compare**
  - **AI review again:** shown when an API key is saved

**The report** (`report.pdf` / `report.html`) contains:
- your brand header and the score
- the summary
- the before/after section, when compared
- the first screen at every size
- the mobile menu screenshots
- one card per issue, with where it is, why it matters, close-up screenshots outlined in red, and how to fix it
- the list of checks that passed
- what was tested
- your closing call to action

![Client report](docs/screenshots/report.png)

### Batch scan

Paste one address per line and click **Queue scans**. Scans run one after another. The queue on the right shows each site's status and score, with **Open** on finished ones and **×** to stop one. **Clear finished** tidies the list.

Use it to audit a list of prospects overnight, or to re-check all your clients at once.

### Reports

Every scan you have run, newest first, with score and issue counts. Use the search box to filter by site. Click a report to open its details on the right: the full result, the message, the quote, and buttons to open the report, re-scan and compare, run the AI review again, or **Delete report** (moves it to the recycle bin).

Reports are saved in `Documents\Breakpoint QA Reports` (change it in Settings). Each scan is one folder:

| File | What it is |
|---|---|
| `report.pdf` | The report to send |
| `report.html` | The same report as one file with screenshots embedded |
| `findings.json` | Raw scan data |
| `review.json` | The review (built-in or AI). See [Editing a report by hand](#editing-a-report-by-hand). |
| `compare.json` | Before/after data, when compared |
| `evidence/`, `screenshots/` | Close-ups of each problem and the full page at every size |

### Before / after

Shows the client exactly what your work changed. There are three ways to get it:

1. **Re-scan & compare** on any result or report: the quickest way after you finish a fix.
2. Turn on **Compare with the last scan of the same site** before scanning.
3. The **Before / after** screen: pick the site, the "before" scan and the "after" scan, then click **Compare and update report**.

The newer report gains a **Progress** section: score before → now, issues before → now, and three lists: **Fixed**, **Still open** and **New**.

### Monitors

Re-scans client sites on a schedule. Enter the site, an optional **site password** (for password-protected Webflow sites), choose **Every day / week / month** and the brand, then click **Add monitor**. Each run is compared with the previous one, and you get a desktop notification when the score drops or a new high-priority issue appears.

Each monitor shows its score history as a small chart, the latest score, and buttons to **Run** now, open the latest **Report**, add, change or remove the site password (lock icon), **Pause** and delete.

Monitors run while the app is open or minimised to the tray. To keep them running after a restart, turn on **Start when the computer starts** in Settings. The app then opens hidden in the tray.

### Brands

Each brand controls what the report shows:
- **Profile name:** only for you, used in the drop-downs
- **Name on the report** and **Tagline:** "Prepared by …" in the header. Leave the name empty for an unbranded report.
- **Logo:** PNG, JPG, SVG or WebP, under 1 MB
- **Accent colour:** the report header and closing box
- **Closing box:** heading, text, button label and link. Leave the text and link empty to remove the box.
- **Price tiers** (up to three: name, price, what it covers): used for the quote suggestion

The live preview shows the report header as you edit. **Make default** sets the brand used for new scans.

Tip: keep one brand with your own name and gig link, and one unbranded profile for agencies that resell your work.

![Brand editor](docs/screenshots/brands.png)

### Settings

- **Reports:** where report folders are saved.
- **AI review (optional):** paste an Anthropic API key (it starts with `sk-ant-`; create one at console.anthropic.com). The key is encrypted with your operating system's secure storage. Here you can also:
  - **Test** the key
  - choose the model: Opus is the most thorough; Sonnet and Haiku cost less
  - switch AI review on or off for new scans
  - **Remove** the key

  You pay Anthropic directly for what you use.
- **Browsers:** shows whether Chrome, Edge, a downloaded Chromium and the Safari engine are ready, with **Download** buttons for the last two.
- **Scan defaults:** the starting position of every [scan option](#scan-options).
- **App:**
  - **Start when the computer starts:** needed for monitors after a restart
  - **Keep running in the tray:** closing the window keeps monitors and scans going
  - **Reduce motion:** turns off animations
  - **Automatic updates:** off by default while the repository is private. See [Sharing it later](#sharing-it-later).

---

### Getting the best results

1. **Scan the real address visitors use** (for example `www.client.com`), not an old domain that redirects. For pre-launch work, scan the `webflow.io` staging address and enter the site password if there is one.
2. **Start from the home page** with 5 pages. The scanner follows links from the first page and takes one page per section, so it covers each template once. For a deeper audit, go up to 10 to 15 pages, or run separate scans that start from key pages (for example `/pricing`).
3. **Turn on the Safari engine** for anything visitors use on phones. iPhone-only layout bugs are common and Chrome won't show them.
4. **Leave cookie banner clearing on.** Otherwise the banner can cover the first screen at every size and hide real problems.
5. **Read the report once before sending it.** The built-in review removes the usual false alarms, but some checks (marked "Confirm it in the screenshot") can flag intentional design, such as a decorative word behind a heading. Remove anything that is intended (see below).
6. **Add an API key for the strongest review.** The AI review looks at every screenshot, so it can judge visual cases the rules can't, and it lists problems it noticed that the scanner didn't measure, under **Seen in screenshots, not measured**. Check those yourself before mentioning them to a client.
7. **Set up your brand and price tiers first,** so every report is ready to send with a quote suggestion.
8. **Re-scan after every fix** and send the before/after report. Clients understand "12 issues → 0" instantly.
9. **If the first screen shows a "verify you are human" page,** the site blocked automated browsers. The app marks the scan as possibly not valid. Those sites can't be scanned this way.

### A workflow for winning and keeping clients

1. **Find:** queue a list of prospect sites in [Batch scan](#batch-scan) (only sites you are quoting for or were asked to audit).
2. **Pitch:** open each report, check it, copy the drafted message and attach the PDF. Use the suggested quote as a starting point.
3. **Fix:** do the work, then click **Re-scan & compare**.
4. **Prove:** send the before/after report.
5. **Retain:** add the site to [Monitors](#monitors) and offer monthly checks. You hear about breakages before the client does.

### Understanding the findings

| Area | What is checked |
|---|---|
| Layout | Sideways scrolling (and which element causes it), text overlapping text, text spilling out of its box, cut-off text, missing mobile viewport setting |
| Images | Broken, stretched, shown larger than the file allows, files over 500 KB, missing alt text, large images with empty alt text |
| Links | Broken links to your own pages (confirmed in a real browser), broken links to other sites, links that go nowhere (`#`) |
| Mobile | Menu opens, reachable and closes; tap targets under 24×24 px; text under 12 px |
| Accessibility | WCAG 2.1 AA automated rules (contrast, link and button names, heading order and more) |
| SEO basics | Page title, meta description, H1 count, language, social sharing image, favicon, hidden from search engines, form fields with no label |
| Technical | JavaScript errors, console errors, files that fail to load, "Made in Webflow" badge |
| Performance (guide) | Time for the main content to appear, total page download size |

Screen widths: 1920, 1440, 1280, 991, 767, 478 and 375 px, matching Webflow's breakpoints. 991 px and below are tested as touch devices with a mobile browser identity. The Safari engine adds 1440 and 390 px.

**False alarms the built-in review removes automatically:**
- the badge and noindex on `webflow.io` staging sites
- console messages and failed files that come only from analytics, ads or embeds
- "#" links that belong to dropdowns, tabs or sliders

It also lowers sideways scrolling of 4 px or less to low priority.

### Editing a report by hand

Each report folder has a `review.json`. Open it in any text editor to change the report:

```json
{
  "reviewed": true,
  "summary": "First paragraph.\n\nSecond paragraph.",
  "dismiss": [{ "id": "F7", "reason": "Intended overlap in the hero design" }],
  "severity": { "F4": "low" },
  "notes": { "F2": "Seen on iPhone-size screens only." },
  "message": "Your message to the site owner."
}
```

Finding IDs (F1, F2 …) are shown on each card in the report. Then rebuild the report from a terminal in the app folder:

```
node cli/qa.js render "<report folder>"
```

### Troubleshooting

| Problem | What to do |
|---|---|
| "No browser found" | Install Google Chrome or Edge, or download Chromium in Settings > Browsers. |
| "This site is password protected" | Open **Password-protected site …** on the New scan screen, enter the site password, and scan again. |
| "The site password was not accepted" | Check the password in Webflow (Site settings > General > Password protection). |
| A page shows FAILED in the log | That page timed out (45 seconds) or returned an error. The other pages are still scanned, and the report lists the page as not loaded. |
| The scan says it may not be valid | The site showed a bot check instead of its content. It can't be scanned automatically. |
| The Safari engine was skipped | Download it in Settings > Browsers. |
| AI review warning after a scan | The built-in review was used instead. Test the key in Settings > AI review. The message says what went wrong (key, model access, rate limit or connection). |
| A finding is not a real problem | Remove it in `review.json` and rebuild (see above), or add an API key so the AI review checks the screenshots. |
| Scans are slow | Fewer pages, or turn off Broken links. Heavy sites take longer. |

### What it does not check

Hover effects, animations, forms being submitted, logged-in areas and Firefox. The Safari engine is WebKit on your computer, not a real iPhone. Speed numbers come from your own connection and are a guide only. The report states these limits too.

Only scan sites whose owner asked for an audit or that you are quoting for.

---

## Command line

The same engine runs from a terminal and uses the app's settings, brands and reports folder:

```
npm run scan -- https://example.com --pages 3 --webkit
node cli/qa.js site-a.com site-b.com              # several sites
node cli/qa.js https://site.webflow.io --password secret
node cli/qa.js https://example.com --compare last  # before/after against the latest scan
node cli/qa.js render "<report folder>"            # rebuild after editing review.json
node cli/qa.js list
```

Add `--ai` to use the AI review from the command line. It reads `ANTHROPIC_API_KEY` from the environment.

## For developers

Requirements: Node.js 22.2 or newer, and Google Chrome or Edge.

```
npm install
npx install-electron     # downloads the Electron binary if npm skipped it
npm start                # run the app
npm test                 # 65 checks against a local test site with planted bugs
npm run dist:win         # build the Windows installer into dist/
```

The app is built with [Electron](https://www.electronjs.org/), the framework that turns web code into an installable desktop program (VS Code and Slack use it too). The scanning engine itself is plain Node.js and does not depend on Electron.

| Folder | What's in it |
|---|---|
| `engine/` | Scanner, checks, built-in and AI review, comparison, report. No Electron code, so the command line and tests use it directly. |
| `app/main.js` | Window, job queue, monitors, tray, updates. Holds the encrypted API key. |
| `app/worker.js` | Runs scans and other heavy work in a separate process. |
| `app/preload.js` | The only bridge between the window and the app (a fixed list of commands). |
| `app/renderer/` | The interface: plain HTML, CSS and JavaScript, no framework. |
| `cli/` | Command line. |
| `test/` | Self-test with planted bugs, a clean page, a cookie banner, mobile menus and a password page. |

Run `npm test` after any change to `engine/`. Every planted bug must be caught on the right element and screen sizes, and the clean pages must raise nothing. Releasing a new version is described in [docs/RELEASING.md](docs/RELEASING.md).

## Privacy and security

- Scans and reports stay on your computer. Nothing is sent anywhere except page requests to the site being scanned, plus Anthropic's API when you turn on AI review.
- The API key is encrypted with the operating system's secure storage (Windows DPAPI, macOS Keychain, Linux Secret Service). The window never sees it.
- Site passwords typed for a scan are used once and never written to disk. Monitor site passwords are saved encrypted with the same secure storage as the API key, so monitors can unlock the site on their own.
- The window runs sandboxed with no Node.js access. Reports open in a separate window with JavaScript turned off.

## Sharing it later

The repository is private, so only you and people you invite can see the code and download the installers. Automatic updates are off by default, because installed apps can't read releases from a private repository.

If you decide to let others download it:
- **Make this repository public**, or keep the code private and publish installers to a separate public repository. [docs/RELEASING.md](docs/RELEASING.md) explains both.
- Turn on **Automatic updates** in Settings (or change the default in `engine/settings.js`).
- Consider a code-signing certificate so Windows and macOS stop showing warnings.
- Replace [LICENSE](LICENSE) with the terms you want others to accept.

## License

Private and proprietary. See [LICENSE](LICENSE).
