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
