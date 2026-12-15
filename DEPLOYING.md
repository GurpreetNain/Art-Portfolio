# Deploying to Vercel at gurpreetnain.com

This page explains how the site moves from Netlify to Vercel and how the setup works. It
also lists what Vercel's official documentation says and the steps you need to do
yourself. Research done on 15 December 2026, from Vercel's own docs.

- **Site:** Astro 6, fully static (`output: 'static'`, no adapter)
- **Repository:** `GurpreetNain/Art-Portfolio`, branch `main`
- **Domain:** `gurpreetnain.com` (registered at Hostinger), with `www.gurpreetnain.com` redirecting to it

---

## 1. Why we're moving

- Netlify's free plan gives 300 credits a month, and every production deploy uses some.
- On 15 December 2026 about 25 small pushes in one day left the live site several deploys
  behind. It kept showing removed paintings and missing new effects.
- Vercel's free **Hobby** plan allows **100 deployments a day**, which is far more than this
  site needs.

(GitHub Pages was looked at as well. Vercel was chosen instead because it keeps the custom
cache headers and deploys straight from the existing repo.)

---

## 2. What Vercel's docs say

### 2.1 Astro on Vercel
<https://vercel.com/docs/frameworks/frontend/astro>

- "You can deploy a static Astro app to Vercel with zero configuration." **No adapter is
  needed.** An adapter is only for extras such as Vercel Web Analytics or Image Optimization.
- Vercel detects Astro and fills in the build settings automatically
  (<https://vercel.com/docs/builds/configure-a-build>). The build runs `npm run build`, so
  our `prebuild` Substack step still runs. Check that the output directory shown under
  **Settings → Build and Deployment** is `dist`.
- "Vercel automatically caches static files at the edge after the first request" and keeps
  them for up to 31 days on its network.
- Don't use `vercel.json` to rewrite URL paths in Astro projects. We only use it for headers.

### 2.2 Node.js version
<https://vercel.com/docs/functions/runtimes/node-js/node-js-versions>

- New projects use the latest Node LTS on Vercel. The versions available are 26.x
  (default), 24.x and 22.x.
- `engines.node` in `package.json` overrides the project setting. Ours is `">=22.12.0"`,
  which all three satisfy. To pin one version, set it under **Settings → Build and
  Deployment → Node.js Version**, or change `engines` to e.g. `"22.x"`.

### 2.3 Custom domain
<https://vercel.com/docs/domains/working-with-domains/add-a-domain> ·
<https://vercel.com/docs/domains/set-up-custom-domain>

- **Order:** add the domain in the project first (**Settings → Domains → Add**), then create
  the DNS records the dashboard shows.
- **Apex (`gurpreetnain.com`):** an `A` record for `@`, using the IP address Vercel shows.
- **www:** a `CNAME` record for `www`. "Each project has a unique CNAME record", for example
  `d1d4fc829fe7bc7c.vercel-dns-017.com`. Copy the exact value from your dashboard rather than
  using a generic address.
- **Redirect:** "Add both domains to the project and configure a redirect to your preferred
  domain." Adding the apex prompts you to add `www` as well. We redirect `www` to the apex.
- **Conflicts:** "Check for conflicting A, AAAA, or CNAME records for the same hostname."
  Remove the old Netlify ones.
- **HTTPS:** "The certificate typically provisions within a few minutes of DNS verification."
  Nothing to switch on.

### 2.4 Deploy hooks, for the daily Substack check
<https://vercel.com/docs/deploy-hooks>

- **Creating one:** project → **Settings → Git → Deploy Hooks**. Give it a name, pick the
  branch (`main`) and create it.
- **The URL** looks like `https://api.vercel.com/v1/integrations/deploy/<project-id>/<hook-id>`.
- **Triggering it:** send a `GET` or `POST` request to the URL. No login is needed. It
  deploys the branch chosen when the hook was made.
- **Limits:** 5 hooks per project on Hobby; 60 triggers per hour per project.
- **Keep it private:** anyone who has the URL can trigger a deploy, so store it as a
  GitHub secret.

### 2.5 Hobby plan limits
<https://vercel.com/docs/plans/hobby> · <https://vercel.com/docs/limits>

| What | Hobby limit |
|---|---|
| Deployments created | 100 per day |
| Build time | 45 minutes per deployment (ours takes about 5 minutes from cold) |
| Build machine | 2 vCPUs, 8 GB memory |
| Fast Data Transfer | first 100 GB |
| CDN requests | first 1,000,000 |
| Custom domains | 50 per project |
| Deploy hooks | 5 per project |

If a Hobby limit is exceeded, that feature pauses until 30 days have passed.

**Commercial use:** Vercel's Hobby plan is meant for personal, non-commercial projects; see
the fair-use section of Vercel's terms (<https://vercel.com/legal/terms>). The specific
wording wasn't on the pages read, so check it yourself. If you start selling paintings
through the site, you may need the Pro plan.

### 2.6 `vercel.json` headers
<https://vercel.com/docs/project-configuration/vercel-json>

- `headers` is a list. Each entry has a `source` path pattern and a list of `key` and
  `value` pairs.
- We use it to carry over the browser-caching and security headers that `netlify.toml`
  used to set.

### 2.7 Vercel for GitHub
<https://vercel.com/docs/git/vercel-for-github>

- "Pushes and merges to the Production Branch (commonly "main") will be made live" on your
  domains.
- Pushes to other branches and pull requests get their own **preview** address. The docs
  don't say whether previews count toward the 100-a-day limit.

### 2.8 GitHub Actions schedule, for the daily check
<https://docs.github.com/en/actions/using-workflows/events-that-trigger-workflows>

- Scheduled workflows run only on the default branch.
- They can be delayed when GitHub is busy; ours runs at minute 30 to avoid the top of the hour.
- In public repositories they're switched off after 60 days with no repository activity.

---

## 3. The setup

| File | Role |
|---|---|
| `vercel.json` | **New.** Long browser caching for built files (`/_astro/*`, one year, immutable) and studio videos (`/studio/*`, one week), plus the `X-Content-Type-Options` and `Referrer-Policy` security headers. Same as the old `netlify.toml`. |
| `.github/workflows/daily-rebuild.yml` | Every morning at 07:00 India time it checks Substack (see below). Running it by hand always rebuilds. |
| `scripts/needs-rebuild.mjs` | Unchanged. If anything can't be reached it says "rebuild", so the site never goes stale. |
| `netlify.toml` | **Deleted.** |
| `site.config.mjs` | `url` stays `https://gurpreetnain.com`; its comment now mentions Vercel. |
| `README.md`, `TO-FILL-IN.md` | Publishing instructions rewritten for Vercel. |
| `.gitignore` | `.netlify/` removed; `.vercel/` was already ignored. |

**How the daily check works:**
1. The workflow runs `scripts/needs-rebuild.mjs`, which compares your Substack feed with
   the essays the live site lists at `https://gurpreetnain.com/reading-room.txt`.
2. If there's a new essay, it sends a `POST` to the Vercel deploy hook stored in the GitHub
   secret `DEPLOY_HOOK_URL`.

**Substack fallback:** `npm run build` runs `scripts/fetch-substack.mjs` first. If Substack
can't be reached, it keeps the saved posts in `src/data/substack.json` and
`public/reading-room/`. Both are committed to git, so Vercel can always build. This was
tested with a fresh clone and an unreachable Substack address: it built all 52 pages and
kept all 5 posts.

---

## 4. Build checks

- `npm run build` completes and builds 52 pages.
- No `netlify` text anywhere in `dist`.
- Every sitemap address is on `https://gurpreetnain.com/`, and the canonical link is
  `https://gurpreetnain.com/`.
- `vercel.json` is valid JSON.

---

## 5. What you need to do, in order

1. **Commit and push** these changes (GitHub Desktop → Commit → Push).
2. **Create the Vercel project.** Sign up at <https://vercel.com> with **Continue with
   GitHub**. Choose **Add New → Project → Import** `Art-Portfolio`. Leave the detected Astro
   settings, check the output directory is `dist`, and press **Deploy**. The first build
   takes about 5 minutes. Open the `*.vercel.app` address it gives you to check the site.
3. **Add the domain.** Project → **Settings → Domains → Add** → `gurpreetnain.com`. Accept
   adding `www.gurpreetnain.com`, set to **redirect to `gurpreetnain.com`**. The dashboard
   then shows the exact DNS records.
4. **Change DNS at Hostinger** (**DNS records**):
   1. Delete the A record `@ → 75.2.60.5`, which is Netlify's.
   2. Add the A record for `@` with the IP Vercel shows.
   3. Edit the CNAME `www` from `art-portfolio-xmiq.netlify.app` to the value Vercel shows
      (for example `xxxxxxxx.vercel-dns-017.com`).
   4. Make sure no other A, AAAA or CNAME records remain for `@` or `www`.
5. **Wait** a few minutes to a few hours. Vercel shows a tick by each domain once it's
   verified, and HTTPS turns on by itself.
6. **Switch on the daily Substack check.**
   1. Vercel project → **Settings → Git → Deploy Hooks**: name `daily`, branch `main` →
      **Create Hook**, then copy the URL.
   2. GitHub → **Art-Portfolio → Settings → Secrets and variables → Actions → New
      repository secret**: name `DEPLOY_HOOK_URL`, value the URL.
   3. If the secret already exists from Netlify, replace its value with the Vercel URL.
7. **Retire Netlify.** In Netlify, remove `gurpreetnain.com` from the site, or delete the
   site, so nothing there still claims the domain.

### Checking it worked
- **DNS (PowerShell):**
  - `Resolve-DnsName gurpreetnain.com` should show the IP Vercel gave you.
  - `Resolve-DnsName www.gurpreetnain.com` should show the Vercel CNAME.
- **The site:** <https://gurpreetnain.com> loads with a padlock, and
  <https://www.gurpreetnain.com> redirects to it.
- **Deploys:** the Vercel dashboard's **Deployments** list shows a new production
  deployment for each push.
- **The daily check:** GitHub → **Actions → Daily rebuild → Run workflow**, then watch a new
  deployment appear in Vercel.

---

## 6. Day-to-day

- **Changing the site:** commit and push to `main`; it's live in a few minutes. You get 100
  deployments a day, but bundling small edits into one push still keeps things tidy.
- **New Substack essays:** they appear the next morning on their own. To publish one sooner,
  go to **Actions → Daily rebuild → Run workflow**.
- **If the morning check stops:** GitHub pauses it after 60 days with no repository
  activity. Switch it back on under **Actions**.
