# The mirror site (disaster plan 4)

The site normally lives on GitHub Pages: **https://letmeguess-it.github.io/Geodd/**. The mirror is a second,
identical copy on Cloudflare, so the site stays reachable if GitHub Pages is down. It updates by itself from `main`:
every merge publishes to both places. Nothing on the site changes, and it costs nothing (Cloudflare serves static files
free, with no traffic limit; at most 20,000 files of up to 25 MiB each, and the site has about 1,000 files, none over 4 MB).

`wrangler.jsonc` at the top of the repository tells Cloudflare what to publish: the `site/` folder. Its one step before
publishing (`build.command`) runs `scripts/stamp_versions.py`, which adds the automatic `?v=` cache stamps to
`index.html` in Cloudflare's own copy, the same way GitHub Pages does. Each page tells search engines that the GitHub Pages address is the main one (`<link rel="canonical">` in
`site/index.html`), so the two copies don't compete in search results.

## Setting it up (once, about 15 minutes, done by the owner)
1. Sign up for a free Cloudflare account at https://dash.cloudflare.com/sign-up (no card needed for the free plan).
2. In the dashboard: **Workers & Pages** > **Create**, and choose to import a Git repository as a Worker (Cloudflare's
   current way for static sites; the older Pages product also works, but needs its own settings).
   Connect GitHub when asked, and give the Cloudflare app access to **letmeguess-it/Geodd** only.
3. Settings for the project:
   - Project name: `geodd` (must match `name` in `wrangler.jsonc`)
   - Production branch: `main`
   - Build command: leave empty (`wrangler.jsonc` runs the stamp script itself during the deploy)
   - Deploy command: `npx wrangler deploy` (the default)
4. **Save and Deploy.** After a minute the mirror is live at `https://geodd.<your-subdomain>.workers.dev`.
5. Turn off copies of other branches: in the project's **Settings** > **Build**, untick builds for non-production
   branches (Cloudflare may word it slightly differently), so `dev-test` and work branches are never published.
6. Open the mirror address and check the globe, a Key Card and Practice. Then send the address to Claude, which adds it to
   the About box and to this page.

## When GitHub Pages is down
- Nothing needs to be done to keep the mirror running: it is already live.
- Tell visitors to use the mirror address (the About box lists it once it is set up).
- If a merge needs to reach the mirror while GitHub itself is down, it can't: both copies are built from GitHub. The
  mirror keeps serving the last version it has.

## When the mirror needs changing
- `wrangler.jsonc` and this page go through the normal dev-test workflow like any other file.
- To stop the mirror: delete the project in the Cloudflare dashboard. Nothing in the repository depends on it.

## Moving the main site to Cloudflare (only if GitHub Pages goes away for good)
1. Make sure the mirror is live and up to date (step 6 above).
2. Through the dev-test workflow, change the canonical link in `site/index.html` to the Cloudflare address, so search
   engines treat it as the main one.
3. If you own a domain name, add it to the Worker as a custom domain (project > **Settings** > **Domains & Routes**),
   so the address never has to change again.
4. Optional: turn off GitHub Pages (repository **Settings** > **Pages**). The repository on GitHub stays the source either
   way; if GitHub itself were gone, push the repository to another Git host and connect Cloudflare to it (step 2 above).
