# VTH Thank You Spin: redesign prototype

Static redesign of the Vocational Training Hub "Thank You Spin" site.

| File | What it is |
| --- | --- |
| `index.html` | Customer spin page (enter code, spin the wheel, accept prize) |
| `staff/index.html` | Staff portal (login, dashboard, codes, recurring spins, rewards, email templates, activity log, legal pages, team) |
| `vth-logo.svg` | Logo |

Both pages are self-contained HTML (inline CSS/JS) with sample data. They are not connected to the live VTH backend.

**Live site:** https://vth-thank-you-spin.vercel.app/ · staff portal: https://vth-thank-you-spin.vercel.app/staff/

## How updates go live

```
your computer  →  GitHub (main branch)  →  Vercel (deploys automatically)
```

Every push to `main` is deployed to the live site within about a minute. There is no build step: Vercel serves the files as they are.

### One-time setup

1. Get write access to this repo from the owner.
2. Clone it:

   ```bash
   git clone https://github.com/sohilhunani/SPIN.git
   cd SPIN
   ```

### Each update

1. Get the latest version first, so you don't overwrite someone else's change:

   ```bash
   git pull
   ```

2. Edit the files. To preview locally, run a small web server from the repo folder and open http://localhost:8000 (the logo and `/staff/` link need a server, not a double-clicked file):

   ```bash
   python3 -m http.server 8000
   ```

3. Commit and push:

   ```bash
   git add -A
   git commit -m "Describe the client change"
   git push
   ```

4. Check the live site after about a minute. Deployment status is under **Deployments** in the Vercel project `vth-thank-you-spin`.

### Safer option for bigger changes

Push to a branch instead of `main` (`git checkout -b my-change`, then `git push -u origin my-change`). Vercel builds a separate preview link for that branch, which you can share with the client before merging into `main`.

### Undo a bad update

In Vercel → Deployments, open the last good deployment and choose **Promote to Production** (instant rollback). Then fix or revert the commit in GitHub (`git revert <commit>` then `git push`).
