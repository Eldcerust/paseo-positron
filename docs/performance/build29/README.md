# Pill Hub regression checks, Build 29

## PORT-118 and desktop search

Compared the plugin popover, menu and registry with [getpaseo/paseo at a0566afb0](https://github.com/getpaseo/paseo/tree/a0566afb06ea7c3971e3368f62818bbc48213f6a). The upstream popover source was already identical. For Chromium, keep the web scroll and input adapters because the upstream native adapters use a runtime require that the browser fixture lacks.

The Chromium fixture used local Pill Hub, Export, Workspace Links and Shell Yeah client code with a synthetic agent and mock RPCs. It did not execute commands. Before the fix, both sets of menu components gave Run a 392 px container with 420 px of content. After limiting widths inside the hub, the same container measured 392 px for both clientWidth and scrollWidth. The test selected Run, searched for Export, cleared search and returned to Run. Missing icons in this fixture exposed a zero-size clear button. The existing button now keeps a 24 px hit area.

Run the checked-in regression in packages/app with `npx vitest run src/plugins/buttons/view.browser.test.tsx`. The test uses a 416 px hub with 12 px side padding and a 420 px tool. Verify the switches also fit after resizing a packaged desktop window.

## PORT-115 and PORT-117

The mobile browser test in `mobile-shell/pill-test.mjs` uses the original host tab strip and React Native Web controls. With synthetic keyboard heights of 540, 460 and 540 px, the tool body follows the available height. It checks horizontal and vertical swipes and both switch positions. The real iOS keyboard and VoiceOver still need verification. The desktop browser fixture cannot establish native iOS sheet behavior.

## PORT-116

The original three-client recovery skipped other contributions when old mobile builds persisted a whole batch of declines. The updated review offers another decision once for multiple blocked clients on one host. These records cannot distinguish a dismissed queue from intentional refusals. All blocked code stays blocked until approved. Mobile console entries labelled Mobile catalog review record timestamps, plugin IDs and verdicts for eligible clients. They omit host URLs, bundle contents and messages.

The browser fixture installed approved plugins directly. Seeing Export in that fixture does not establish which clients the affected phone received or approved. Compare the same workspace host and chat on both devices before closing this issue.

## PORT-118 retest in macOS WebKit

On January 2, 2027, the running application in /Applications identified its revision as 7a6d52e02 (dirty). Its exported UI lacked the width rule. The Build 29 release carried clean revision e79680851. Each packaged runtime served its own UI through Elysia to an isolated WKWebView with the same test daemon and original Pill Hub, Export, Links and Shell Yeah clients. The command field was focused. No command was submitted or preference toggled.

[Measured bounds](webkit.jsonl) list client and scroll widths from the first switch outward and the distance from each control’s right edge to the panel’s right edge in CSS pixels. Negative distances indicate overflow. In dark mode the old panel contained a 420 px child in 392 px. Its switches extended 15 px past the edge. Build 29 measured 392 px for both widths, with 13 px remaining after the switches. A second Build 29 run requested light appearance, switched tabs and resized the window from 1100 × 760 to 980 × 690 with the same margins. This harness tests the packaged UI and host independently of Tauri window management.

After installing and relaunching Build 29, the desktop UI host served JavaScript SHA-256 `dd44f380b2bc45558b8e43163f759790420e670c9d3220366471063eec43f4e3`, identical to the release archive. The last three measurements use that live UI in separate WKWebViews connected to the isolated test daemon. The focused Run panel fit at 1030 × 710 and 920 × 620 after tab changes. At 533 × 476 the app uses a scrollable compact sheet. After scrolling the switches into view, the measured right margin was 14 px. The check did not automate the user's personal window.
