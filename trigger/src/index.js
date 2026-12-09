// Pini-bot trigger.
//
// WHY THIS EXISTS
//
// fetch-levels.yml asks GitHub for a run every 5 minutes. GitHub does not promise that, and for
// this repo it delivered 1 to 4 runs a DAY (measured 2026-12-07: 8/day in late October, 1-4/day
// in December). The levels files went hours stale while every run reported success.
//
// A run started through the API is not subject to that throttling, so this Worker asks for one
// on Cloudflare's timer instead. The workflow's own schedule stays as a slow fallback.

export async function dispatch(env, fetchImpl = fetch) {
  if (!env.GITHUB_TOKEN) {
    throw new Error("GITHUB_TOKEN is not set (npx wrangler secret put GITHUB_TOKEN)");
  }
  const url = `https://api.github.com/repos/${env.GITHUB_REPO}/actions/workflows/${env.GITHUB_WORKFLOW}/dispatches`;
  const res = await fetchImpl(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "pini-bot-trigger",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ref: env.GITHUB_REF || "main" }),
  });
  if (!res.ok) {
    // 401 = the token expired or was revoked; 403/404 = it lacks Actions write on the repo.
    const body = (await res.text()).slice(0, 300);
    throw new Error(`GitHub refused the dispatch: HTTP ${res.status} ${body}`);
  }
  return res.status;
}

export default {
  async scheduled(controller, env, ctx) {
    // A throw marks this run as failed in the Cloudflare dashboard and logs, which is the only
    // place a dead token will show up.
    const status = await dispatch(env);
    console.log(`dispatched ${env.GITHUB_WORKFLOW} on ${env.GITHUB_REPO}: HTTP ${status}`);
  },
};
