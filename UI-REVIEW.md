# BobbyRoots — shared product UI adoption (v0.1)

## Scope and direction
- Product: private family archive for browsing and maintaining connected family records.
- Character: quiet, approachable, archival.
- World: a genealogy workspace with neutral chrome and green relationship focus.
- Moment: the family diagram, where people and relationship types carry the information.
- Signature: a clearly outlined focus person and a small, readable relationship legend.

The login's forest-colored radial gradient, cream card, standalone serif heading, unrelated glyph and inconsistent field/button sizes did not match the approved collection identity. The v4 tree extension used a second set of control, card and relationship colors. This incremental pass adopts the **exact** approved [product UI standard](https://github.com/robteee/robholdings-brand/blob/main/guidelines/PRODUCT-UI.md) and BobbyBeats component styles rather than inventing a second design system. BobbyRoots uses its approved green accent (`#1EE59A`) and existing favicon. No visual assets are borrowed from external proprietary applications.

## Implementation
- Login uses the shared dark surface, branded header, product panel, input and button primitives, 4px spacing rhythm, 8px control and 12px panel radii. Clear label, focus, password visibility, busy/error text and reduced-motion treatment. The original username/password field IDs, metadata, footer, unlock script and noindex stay in place.
- After successful decryption, the local shared styles and narrowly scoped `archive-ui.css` apply the component design to the known v4 tree selector, profile actions, link editor fields and buttons, unlink control, lock button and family diagram. No changes to the underlying graph, ancestry logic, pan/zoom, save or export.
- The Family mode uses a dark chart surface with neutral nodes and green focus outline. Solid and dashed relationship paths are explicitly labeled. Fan and Pedigree preserve their original chart colors and layouts; the privately encrypted source for other pages has not been inspected or broadly restyled.
- The shared base control selector outranks the primary rule for background and border. A specific local CTA override corrects this without modifying the canonical shared CSS. Recommend addressing this once in the central template after coordinating other adopters.
- No third-party frameworks or runtime CDN dependencies. Keep the current archive ciphertext, encryption parameters, local edit storage key, original download behavior and publish opt-in unchanged. The original footer CSS and PNG branding assets are preserved byte-for-byte.

## References
- [BobbyBeats reference implementation](https://github.com/robteee/robholdings-music-auditor/tree/main/dashboard_ui/brand), [RobHoldings brand rules](https://github.com/robteee/robholdings-brand/blob/main/guidelines/BRAND.md), [product UI v0.1](https://github.com/robteee/robholdings-brand/blob/main/guidelines/PRODUCT-UI.md).
- [Unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky, CC BY 4.0 (reviewed skill, signs and tokens; design-audit and spacing methodology only).
- [Open UI](https://github.com/21ar/open-ui/blob/main/AI.md) (reviewed interaction-state and accessibility guidance; existing explicit buttons and focus remain instead of adding gesture-only controls or copying an example).

## Verification and release gate
- `npm test` runs the existing encrypted publish allowlist, syntax, family graph and relationship tests, plus shared CSS hashes, actual loader password visibility and rejected-username state, and generated preview checks (no production ciphertext, no real unlock, syntax).
- Archive SHA-256 remains `17cefd313f31af8c1ae65b4e956f2d25ab445f4521184829d4731362a426da20`.
- `node scripts/build-ui-preview.mjs bobbyroots-ui-preview.html` creates a self-contained Family mode synthetic preview using the real v4 extension and a small fictional adapter. It opens directly to the sample tree, with build-time rendered chart/profile fallback for script-restricted viewers and an optional sign-in design dialog. The fixture is not a replica of the private dashboard; it must never be deployed with the production archive. All preview edits are temporary in-memory only.
- `BROWSER_BIN=/path/to/chrome node scripts/test-ui-browser.mjs` optionally verifies the preview using an already-installed Chrome/Chromium and produces four screenshots. A PR-only workflow performs these checks where Chrome is available. It cannot deploy Pages. The local workspace Chromium executable was missing its binary. PR browser checks execute remotely against the fictional adapter; real private-archive QA is still pending.
- Before releasing: use an isolated, password-protected preview; verify real unlock, Fan/Pedigree/Family, touch drag and zoom, relationship edit, encrypted edit save/reload/lock and exports on desktop and mobile. A real-password test was not possible here because the original archive and password are deliberately unavailable. Do not merge or describe this as fully verified until reviewed.
