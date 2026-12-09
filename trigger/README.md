# Pini-bot trigger (Cloudflare Worker)

Starts the `Fetch levels` GitHub job every 5 minutes.

GitHub's own schedule is not reliable for this repo: it asked for a run every 5 minutes and got
1 to 4 a day (measured 2026-12-07), so `ES.csv` / `MES.csv` went hours stale while every run
reported success. This Worker asks GitHub for a run through the API on Cloudflare's timer.

## Set up (once)

1. **GitHub** — create a fine-grained personal access token:
   Settings → Developer settings → Personal access tokens → Fine-grained tokens.
   Repository access: only `UluKanu/pini-bot`. Permissions: **Actions → Read and write**.
2. **Cloudflare** — from this folder:

       npx wrangler login
       npx wrangler deploy
       npx wrangler secret put GITHUB_TOKEN     # paste the token when asked

## Check it

- **GitHub** → Actions → Fetch levels: a new run every 5 minutes, marked `workflow_dispatch`.
- **Cloudflare** → Workers → `pini-bot-trigger` → Logs, or `npx wrangler tail` here.
- The file itself: `curl -sI https://pub-209a98fdfe864fbfa5e00fe791584dea.r2.dev/MES.csv | grep -i last-modified`

## When it stops

If the token expires or is revoked, each Worker run fails with `GitHub refused the dispatch:
HTTP 401` and the feed quietly drops back to GitHub's slow schedule. Nothing else alerts.
Make a new token and run `npx wrangler secret put GITHUB_TOKEN` again.
