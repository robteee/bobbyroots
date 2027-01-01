# BobbyRoots — encrypted static family archive

Production: https://bobbyroots.robholdings.com. GitHub Pages + GoDaddy DNS, no Cloudflare.
The login uses shared username `family` and the separately delivered randomly generated password.
The username is a label, not an independent security factor. No password or original data belongs in Git.

## Security model
The complete original dist directory is encrypted in archive.json using AES-256-GCM with random 32-byte salt, 12-byte nonce, PBKDF2-HMAC-SHA256 (600,000 iterations), and authenticated context. Web Crypto decrypts locally only after a valid password. The loader preserves the original application and rewires local edits to be encrypted, and the corrected GEDCOM export to download from decrypted bytes. Lock reloads the page; no remembered key is stored. Explicitly exported files are plaintext and must be handled privately. Edits remain per browser, not synced. Original scans were not present in the source.
Static hosting permits anyone to download ciphertext and attempt offline guessing. Keep the random password strong, share it privately, and trust the deployed code/hosting account. No individual revocation, server-side rate limiting, or protection against an authorized visitor copying data. Rotating a password does not revoke old snapshots. Keep the repo private if possible; never commit unencrypted source, password files or plaintext data.

## Build and verify
`npm run build` checks the publish allowlist and loader syntax. To test real encryption locally with the original extracted bundle and separately stored password:
```sh
node scripts/test-encryption.mjs /path/to/original/dist /path/to/private-password.txt
python -m http.server 4173 --directory dist
```
Open http://localhost:4173 and test credentials, all sections, mobile navigation, edits and downloads before publishing. To update the original app or rotate password, maintain a private offline copy and run `node scripts/seal.mjs /path/to/original/dist /path/to/private-password.txt`. Encrypted local edits may need export/import before rotation. Never put the private source into this repository.

## GitHub Pages
1. Create private repository robteee/bobbyroots. A private repository needs eligible Pages billing/plan. Upload only this package into the root, including .github. Never upload the original ZIP.
2. Settings > Pages > Source: GitHub Actions. Configure custom domain bobbyroots.robholdings.com.
3. GoDaddy DNS for robholdings.com: CNAME, name bobbyroots, value robteee.github.io, TTL default. Do not touch other records.
4. After testing, Settings > Secrets and variables > Actions > Variables: PUBLISH_FAMILY_ARCHIVE=true. Run the included workflow. Enforce HTTPS when the certificate is ready.
5. Verify signed-out access sees only login, direct raw assets return 404, correct login opens the archive, and incorrect credentials cannot decrypt. Keep the old site live until verified; if the old site is publicly accessible, restrict or retire it after migration.

## v4 family tree and relationship editing
- Fan and Pedigree retain their ancestor layouts, with viewport-sized pan margins on every side. Drag the diagram or blank canvas; Fit chart recenters it.
- Family mode displays connected relatives with parent/child and partner edges and inferred relationship labels. Its depth selector is measured in relationship steps, not direct generations. Select a profile and choose View family to refocus.
- Profiles expose Add or edit relationships: link an existing person or create a new one, choose a parent/child, sibling (shared parent), or partner connection, and unlink direct connections without deleting profiles. A full sibling requires both shared parents; a cousin/aunt/uncle is derived from those links. Conflicting occupied parent positions and ancestry cycles are rejected.
- Edits remain encrypted on the current browser. Export and Restore JSON backup are still the mechanism for moving changes between devices; there is no shared database or automatic synchronization. No family data or password is added to the public tree extension.
- `npm run build` runs syntax, publish allowlist and synthetic relationship tests. Before merging, manually verify real-password unlock, mobile touch/desktop drag, fit/zoom, tree mode selection, edit/reload, and export/restore in an isolated preview. Keep the existing archive ciphertext unchanged.

## Shared product UI
The UI adopts the [RobHoldings product UI standard](https://github.com/robteee/robholdings-brand/blob/main/guidelines/PRODUCT-UI.md) using local token/component CSS and the existing Roots accent. See [UI-REVIEW.md](UI-REVIEW.md) for scope, privacy safeguards and verification. Generate an offline synthetic review with `node scripts/build-ui-preview.mjs bobbyroots-ui-preview.html`. The preview does not use the real archive or credentials and must not be placed in `dist/`.
