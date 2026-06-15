# WR-6.1 Deployment Guide

## Project Profile

| Property | Value |
|---|---|
| Type | Pure frontend SPA (static build) |
| Framework | React 19 + TypeScript |
| Bundler | Vite (output: `dist/`) |
| Backend | None |
| Runtime deps | N/A (browser-only) |
| Environment vars | None required |
| Routing | State-driven (no URL router) |

**Recommended platform: Vercel** (free tier sufficient for private beta).

---

## Step 1 — GitHub Setup

### 1a. Create a GitHub repository

1. Go to https://github.com/new
2. Repository name: `sit` (or any name you prefer)
3. Visibility: **Private** (for beta)
4. Do NOT initialize with README, .gitignore, or license (we have these locally)
5. Click **Create repository**

### 1b. Link local repo and push

Run these commands in your terminal (in the project root `F:\SIT`):

```bash
# Stage all files (including WR-6.1 additions)
git add -A

# Commit everything
git commit -m "WR-6.1 release candidate — DEPLOYMENT_WITH_WARNINGS"

# Add your GitHub repo as remote (use YOUR actual URL from step 1a)
git remote add origin https://github.com/YOUR_USERNAME/sit.git

# Push
git branch -M main
git push -u origin main
```

**Note:** The `.omo/` and `.playwright-mcp/` directories are included — these are workspace metadata. They're harmless in the repo. If you want them excluded, add them to `.gitignore` before the `git add -A` step.

### 1c. Verify GitHub

Visit `https://github.com/YOUR_USERNAME/sit` in your browser. You should see all source files.

---

## Step 2 — Vercel Deployment

### 2a. Create Vercel account

1. Go to https://vercel.com
2. Sign up with your GitHub account (easiest — auto-imports repos)
3. Free plan is sufficient for private beta (100 GB bandwidth, unlimited projects)

### 2b. Import your repository

1. In Vercel dashboard, click **Add New... → Project**
2. Find and select `sit` from your GitHub repos
3. Vercel will auto-detect Vite and pre-fill:

| Field | Auto-detected value |
|---|---|
| Framework Preset | **Vite** |
| Build Command | `vite build` |
| Output Directory | `dist/` |
| Install Command | `npm ci` |

4. **Do NOT change any of these defaults**
5. Environment Variables section — **leave empty** (the app uses none)
6. Click **Deploy**

### 2c. Wait for build

Vercel will:
1. Clone the repo
2. Run `npm ci` (clean install)
3. Run `vite build` → outputs to `dist/`
4. Deploy static files to Vercel's CDN

Build should complete in under 30 seconds. You'll see a green **✓ Ready** with a URL like `https://sit.vercel.app`.

### 2d. Verify deployment

Open the deployment URL. You should see the SIT application loading with its UI.

---

## Step 3 — Verification

### 3a. Basic smoke test

| Check | What to look for |
|---|---|
| App loads | SIT title visible, no console errors |
| Navigation | Can click between views (Session Selector → Workflow → Analytics) |
| Analytics dashboards | Any dashboard renders data (not blank) |
| No 404s | All assets load (check browser DevTools → Network tab) |

### 3b. SPA routing note

This app uses **state-driven view switching** rather than URL-based routing. This means:
- No `/route` paths to worry about
- No `vercel.json` rewrites needed
- Everything works out of the box on Vercel

### 3c. Run the test suite (optional validation)

Before considering the deployment "live," run the full test suite one more time:

```bash
npm test
```

Expected: 171 test files, 2,215 tests, 5 pre-existing failures in old analytics tests.

---

## Step 4 — Private Beta Configuration

### 4a. Deployment Protection (Vercel free tier)

Vercel's free plan includes **Password Protection**:

1. Go to your project on Vercel → **Settings** → **Deployment Protection**
2. Enable **Password Protection**
3. Set a username and password
4. Share these credentials only with your beta testers

This prevents public access while you validate.

### 4b. Custom domain (optional)

For a more professional beta:

1. Vercel → Project → **Settings** → **Domains**
2. Add your domain (e.g., `beta.sit.app`)
3. Follow Vercel's DNS instructions (add CNAME record at your DNS provider)
4. Wait for propagation (5-30 minutes)

### 4c. Branch-based previews (optional CI/CD)

Every push to any branch creates a preview URL automatically:
- `main` → production (`sit.vercel.app`)
- `feature/xyz` → preview (`sit-git-feature-xyz.vercel.app`)

No setup needed — this is Vercel's default behavior.

---

## Step 5 — Going Public

### 5a. When ready for GA

1. **Disable Password Protection** in Vercel → Settings → Deployment Protection
2. (Optional) Point your primary domain to Vercel
3. No other changes needed — the exact same build goes public

### 5b. Scaling considerations

This is a static SPA — it scales automatically via CDN. There is no server to overload. Vercel's free tier handles:
- 100 GB bandwidth/month (enough for millions of page loads)
- Global CDN edge network
- Automatic HTTPS/SSL

You only need to upgrade if you exceed 100 GB/month bandwidth.

---

## Step 6 — Production CI/CD (optional but recommended)

For automated testing before every deployment, create `.github/workflows/deploy.yml`:

```yaml
name: Deploy
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm test
```

No separate deploy step is needed — Vercel GitHub integration handles deployment automatically when tests pass.

---

## Rollback (if something goes wrong)

**Vercel keeps every deployment.** To roll back:

1. Vercel dashboard → **Deployments** tab
2. Find the last known-good deployment
3. Click the **...** menu → **Promote to Production**

Done in under 30 seconds. Vercel instantly swaps the CDN to serve the previous build.

---

## Summary

```
┌─────────────────────────────────────────────────┐
│  1. GitHub (private repo)                       │
│     ↓ push                                      │
│  2. Vercel (auto-import, auto-build)            │
│     ↓ deploy                                    │
│  3. https://sit.vercel.app (private beta)       │
│     ↓ toggle protection                         │
│  4. Public release (same build, no changes)     │
└─────────────────────────────────────────────────┘
```

**Total steps:** 4  
**Total cost (beta):** $0  
**Time to production:** ~10 minutes  
**Risk:** Near-zero (static SPA, no backend, instant rollback)
