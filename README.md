# Disabled Activation Contract

A local React/TypeScript lab for developers and QA: disabled semantics and blocked activation are independent checks. The seven controlled fixtures compare native disabled, ARIA, a CSS pointer-only pseudo-guard, a guarded callback, and implicit form submission. An enabled reference is a positive control. All writes are just a local counter; there is no real API, data persistence, or network.

## Run

```sh
npm ci
npm run dev
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

On Linux, if the Playwright CDN is unavailable, the pinned npm-packaged Chromium can be used via `PACKAGED_CHROMIUM=1 npm run test:e2e`. This is the alternative tested by this project; the standard Playwright browser remains the default.

Open the Vite URL. Pick a scenario, clear the counter before each trial, then use a physical click, Tab from Before, Enter/Space on the focused button, and (for forms) Enter in the input. Record the observed focus, semantics and count; the matrix compares those observations to the intended contract. Export the local JSON if useful. Manual recordings start pending and remain separate from automated browser assertions.

The browser test uses actual pointer coordinates and keyboard, because Playwright's semantic actionability checks can refuse to click a control marked disabled before the application ever receives input. It measures **committed actions** and independently checks the accessible disabled state using Playwright's `isDisabled()`. A native disabled control is checked for Tab skip; its keyboard trial is intentionally not forced at a control that cannot receive focus. For focusable ARIA controls, Enter/Space really target the control. For forms, Enter in the text input exercises implicit submission. The successful guard is at the submission/action boundary, not just styling.

## Why this exists

- [Primer React #7880](https://github.com/primer/react/issues/7880) explicitly asks for clearer disabled versus aria-disabled/inactive behavior.
- [Storybook #31678](https://github.com/storybookjs/storybook/issues/31678) requests discoverable disabled buttons and separately guarded callbacks.
- [Playwright #35423](https://github.com/microsoft/playwright/issues/35423) and [#31439](https://github.com/microsoft/playwright/issues/31439) show historical semantic/actionability edge cases; [#38625](https://github.com/microsoft/playwright/issues/38625) illustrates a CSS-disabled-looking control causing misleading interactions.
- [W3C APG keyboard interface](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/) describes when disabled controls may need to stay discoverable. [MDN aria-disabled](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-disabled) explains that CSS pointer-events does not suppress keyboard activation. [Playwright actionability](https://playwright.dev/docs/actionability) documents enabled checks.

This is an original synthetic reproduction, **not** evidence that any linked product is currently defective. Existing actionability checks and static linting are valuable; this lab complements them with actual side-effect counts.

## Expected observations

| Scenario | Tab focus | semantics | pointer | Enter | Space | input Enter |
|---|---|---|---:|---:|---:|---:|
| Enabled | reachable | enabled | 1 | 1 | 1 | – |
| Native disabled | skipped | disabled | 0 | 0* | 0* | – |
| ARIA only | reachable | disabled | 1 | 1 | 1 | – |
| Pointer only | reachable | disabled | 0 | 1 | 1 | – |
| ARIA + guard | reachable | disabled | 0 | 0 | 0 | – |
| Form ARIA | reachable | disabled | 1 | 1 | 1 | 1 |
| Form guarded | reachable | disabled | 0 | 0 | 0 | 0 |

\* The native control cannot be focused via Tab; this isn't an attempt to force synthetic keyboard events onto it.

## Scope

Chromium controlled browser test, not a general scanner, AT verification, accessibility certification, or proof of browser interoperability. It intentionally includes defective fixtures so the test suite can confirm that the contract detects failures; a green suite means expected outcomes, including known failures, were observed. Focus semantics are chosen according to this lab's policy, not a blanket recommendation to use ARIA instead of native disabled. Real forms should validate and handle server-side authorization/idempotency independently. No production control, payment, submission, or customer data is involved.
