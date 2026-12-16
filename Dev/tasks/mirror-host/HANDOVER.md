# Hand-over to testing: mirror-host

Time: 2026-12-16T03:59:46+00:00
main: 8a5f949

## Expected result
- The live site looks and works the same. After the owner follows docs/MIRROR.md (Cloudflare account, about 15
  minutes), a second copy runs on a workers.dev address and updates on every merge into main. Search engines are told
  the GitHub Pages address is the main one.

## Tests asked for
- test_mirror: wrangler.jsonc publishes ./site with no server code or build; site fits Cloudflare's free limits (20,000
  files, 25 MiB each); no root-absolute paths; exactly one canonical link to the GitHub Pages address; the guide exists.

## Files to test (3)
- `docs/MIRROR.md`
- `site/index.html`
- `wrangler.jsonc`

## Development logs
- `Dev/logs/developer_2026-12-15_16-30-59.txt`
- `Dev/logs/developer_2026-12-16_03-59-46.txt`
