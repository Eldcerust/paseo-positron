---
id: PORT-110
title: Fix mobile typing stalls and jumping black bottom edge
status: In Progress
updated_date: '2027-01-02T10:35:23Z'
assignee: []
created_date: '2027-01-02T09:08:48Z'
labels: [mobile, performance]
dependencies: []
priority: high
ordinal: 110000
workflow_history:
  - at: '2027-01-02T09:08:48Z'
    status: To Do
  - at: '2027-01-02T09:56:19Z'
    from: To Do
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
While typing in chat, input sometimes freezes, the black bottom edge shoots high up the screen and returns, then the queued characters appear all at once. Test continuous typing with keyboard open in short and long chats, during streaming and after scrolling. Check whether the jump and input delay share a cause.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Correlate input-to-paint delay and main-thread stalls with keyboard, visual viewport, bottom inset and composer height changes.
- [ ] #2 Verify continuous input paints promptly in order without bursts, loss, duplication or cursor jumps on iOS and Android.
- [ ] #3 Verify the bottom edge stays stable through typing, multiline wrapping, keyboard transitions and scrolling. Record device, build and before/after traces.
<!-- AC:END -->

## Investigation notes

In `mobile-shell/ios-interactions.js`, resize events immediately update body height and top from visualViewport while scroll events use requestAnimationFrame. Trace transitions across the 80 px keyboard threshold. Android uses system bar and IME insets in `MainActivity.kt`. Check input latency independently of layout on both platforms.

### iPhone evidence from the 16:08 captures

The inline question answer field has focus while the main composer is empty. In the first frame the app ends around y=1223 with black below. In the second, the keyboard starts at that same position but the app ends around y=648. Submit overlaps the status bar, the focused field is offscreen and the pills and composer have moved upward together by roughly 575 screenshot pixels.

Reproduce by typing into an inline free-text answer during an active turn. Compare against typing directly in the composer. Record window scrollY, visualViewport height, offsetTop and pageTop, body bounds and focused field bounds during keyboard presentation and dismissal. Check for duplicate viewport compensation. Confirm no gap, status-bar overlap or hidden input. The screenshots establish the displacement, not the cause of the input backlog.

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Batched iOS window and visual viewport resize and scroll handling on the same animation frame. Read height and pageTop before writing body geometry. The mobile interaction test simulates 300 notifications in a burst and verifies a single geometry read and the final position. Chromium passed. Still need WKWebView traces for the inline field and composer, including key-to-paint latency and any gap that persists across frames. Android inset handling is unchanged.

Build 25 candidate. The iOS simulator and Android emulator both displayed the full typed answer in a synthetic inline question with the keyboard open. The iOS composer partly overlapped the keyboard. No large black gap appeared in the captured frames. Key latency and transient gaps remain unmeasured.

After Build 25, bounded keyboard pan to the fixed layout viewport. A simulated pageTop of -243 previously shifted the body up 243 CSS pixels. Chromium now passes both negative and excessive offsets plus normal keyboard movement. Confirm actual device offsets before attributing the reported gap to this condition.

Build 26. XCTest verified the 36-character inline answer on the iOS simulator after restoring a pending mock question. The Android emulator displayed the same sequence. No large black gap in the captured frames. The iOS keyboard still overlaps the bottom of the composer. No physical-device latency measurement yet.

Build 27. Captured UIKit keyboard notifications and WKWebView geometry in a temporary simulator-only probe. With a 402 × 874 layout the keyboard began at y=546. Inline focus panned by 262 points, reducing innerHeight to 612. The old 80-point check saw only 66 points and left body bounds at −262 to 612. Focusing the composer gave innerHeight 546 and a 328-point pan. Use documentElement.clientHeight (874 in both cases) to detect and bound keyboard motion. The new regression failed on the old code and passes now.

Both focused fields produced body bounds 0 to 546 after settling. XCTest verified a 36-character answer. Across 45 inline and composer input events the maximum event-to-next-animation-frame time was 50 ms. This excludes time before JS receives the input and is not a measurement of final paint. The Android emulator upgraded from Build 26 and displayed the 36-character answer. Check hardware typing, dictation, multiline input and interactive dismissal before closing.

Build 27 follow-up. Opening Tools while the composer had focus left only the top of the Run sheet visible after keyboard dismissal. Delay Pill Hub presentation until the shell releases its keyboard layout and the new frame is measured. Cancel on dismissal and allow presentation after 650 ms if the final resize never arrives. The original sheet opened fully in two iOS simulator runs, including one without diagnostic instrumentation. Seven Chromium menu tests and the app type check passed.

Original Tools sheet settled at 784/2400 on Android after IME dismissal. 47/74 frames exceeded 50 ms under capture. Device typing still needs verification. See docs/performance/build27/README.md for recorded traces.
<!-- SECTION:NOTES:END -->
