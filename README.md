# 🦁 Lions Club of Colombo Host: Official Website

Sri Lanka's first Lions Club (chartered 15 April 1958). A warm, light-themed, animated website with a built-in admin panel.
It runs on **GitHub + Azure Static Web Apps (Free plan)**, with no servers or databases to pay for.

| Page | What it shows |
|---|---|
| Intro | A Sri Lankan clay lamp is lit; its flame travels to Colombo and the light spreads across a map of Sri Lanka ("One light, passed from hand to hand"), then the site opens. Home page, once per visit; add `?intro` to replay. |
| Home `/` | Hero photo collage, kindness ribbon, impact counters, legacy polaroid, "proud firsts", stories of service, Helen Keller quote, join CTA |
| Our Story `/about.html` | Full history, "golden thread" timeline (1917 → today) that fills as you scroll, emblem and colours, the Lions family |
| Services `/services.html` | "What we have done" counters, areas of service, filterable project spotlights with story pop-ups, upcoming projects + **Luma calendar** |
| Mission & Impact `/impact.html` | Mission, vision, motto, pillars of impact, ripple-effect numbers |
| Leadership `/leadership.html` | EXCO: arch-framed photo, name, "A proud Lion from …", bio, designation (President featured) |
| Memory Wall `/gallery.html` | Polaroid wall filtered by era, sepia-to-colour hover, swipeable lightbox |
| Become a Lion `/join.html` | Benefits, 4-step journey, membership application form (emails the club) |
| Contact `/contact.html` | Contact form (emails the club via Azure Communication Services), socials, map |
| Admin `/admin/` | Small lock icon in the footer. Sign in with Microsoft; only allow-listed emails can edit |

Everything on the site (text, numbers, people, photos, projects, gallery, socials, Luma calendar) is stored in
`src/data/content.json` and editable from the admin panel.

---

## How it works (and why it's free)

```
Visitor ──► Azure Static Web Apps (Free) ──► src/ (HTML/CSS/JS) + data/content.json
                    │
                    └─► /api/* (managed Azure Functions, included free)
                          ├─ /api/contact        → Azure Communication Services Email → club inbox
                          └─ /api/manage/*       → (admins only) commit content.json / photos to GitHub
                                                     └─► GitHub Action redeploys the site (≈1–2 min)
```

* **No database.** The GitHub repo *is* the database. Every admin "Publish" is a commit, so you get full history and can undo anything.
* **Admin login** uses Static Web Apps' built-in Microsoft sign-in. The API then checks the email against an allow-list.

| Service | Cost |
|---|---|
| GitHub repo + Actions | Free |
| Azure Static Web Apps, Free plan (hosting, SSL, custom domain, auth, managed API) | Free |
| Google Fonts, Google Maps embed, Luma calendar embed | Free |
| Azure Communication Services **Email** | ⚠️ **Pay-as-you-go only: about US$0.00025 per email** (≈ US$0.25 per 1,000 emails). There is no permanent free tier. For a club's volume this is a few cents a year. If your Azure subscription has free credits, they cover it. |

---

## 1. Put the code on GitHub

```bash
git init && git add . && git commit -m "Lions Club of Colombo Host website"
git branch -M main
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```

## 2. Create the Static Web App (Free)

1. Azure portal → **Create a resource → Static Web App**.
2. Plan type **Free**. Region: closest to Sri Lanka (e.g. *East Asia*).
3. Deployment source: **Other**. This repo already includes the GitHub Action, so Azure doesn't need to add its own.
4. After it's created, open it → **Overview → Manage deployment token** → copy the token.
5. GitHub repo → **Settings → Secrets and variables → Actions → New secret**:
   `AZURE_STATIC_WEB_APPS_API_TOKEN` = the token.
6. Re-run the action (or push any commit). The site goes live at the `*.azurestaticapps.net` URL shown in Azure.
   Add your own domain under **Custom domains** (free SSL).

> Alternative: choose **GitHub** as the source in step 3 with *App location* `src`, *API location* `api`, *Output* empty.
> Azure then adds its own workflow file, so delete `.github/workflows/azure-static-web-apps.yml` to avoid deploying twice.

## 3. Give the admin panel permission to save (GitHub token)

1. GitHub → your avatar → **Settings → Developer settings → Fine-grained personal access tokens → Generate new token**.
2. Repository access: **Only select repositories →** this repo. Permissions: **Contents: Read and write**. Nothing else.
3. Azure → your Static Web App → **Settings → Environment variables** (Application settings) → add:

| Name | Value |
|---|---|
| `ADMIN_EMAILS` | Comma-separated admin emails, e.g. `president@gmail.com,secretary@outlook.com` |
| `GITHUB_TOKEN` | the fine-grained token |
| `GITHUB_REPO` | `owner/repo` |
| `GITHUB_BRANCH` | `main` |

You can also hard-code admins in `api/src/lib/auth.js` (`HARDCODED_ADMINS`). Both lists are combined.
Admins sign in with that email as a **Microsoft account** (work/school or personal Outlook/Hotmail/Live).
A Gmail address works too if it has been registered as a Microsoft account at account.microsoft.com.

> The token expires (GitHub's maximum is usually 1 year). Put a reminder in the club calendar to renew it.

## 4. Contact & membership emails (Azure Communication Services)

1. Azure → **Create → Email Communication Services** → open it → **Provision domains → Add a free Azure subdomain**.
   You get a sender like `DoNotReply@xxxxxxxx.azurecomm.net`. You can add your own domain later.
2. Azure → **Create → Communication Services** → open it → **Email → Domains → Connect domain** → pick the domain above.
3. Communication Services → **Keys** → copy the **connection string**.
4. Add to the Static Web App's environment variables:

| Name | Value |
|---|---|
| `ACS_CONNECTION_STRING` | the connection string |
| `ACS_SENDER` | `DoNotReply@xxxxxxxx.azurecomm.net` |
| `CLUB_INBOX` | where messages go (comma-separate several) |
| `SEND_CONFIRMATION` | `true` to also send the visitor a thank-you email (doubles the email count) |

Replies go straight to the visitor (Reply-To is set). The form has spam protection (honeypot + timing check).
Azure-managed sender domains have low sending limits, which is plenty for a club.

## 5. Luma calendar

Admin → **Club details & contact → Luma calendar**. Paste your calendar ID (`cal-…`), the embed URL, or the whole
`<iframe>` code from Luma (*Calendar → Share/Embed*). It appears in **Services → Upcoming**. Leave it empty to hide it.
Per-event registration links can be added under **Upcoming projects**.

---

## Using the admin panel

* Footer → 🔒 → sign in → edit any section in the left menu.
* **Lists** (leaders, projects, gallery, timeline…): add, edit, reorder ↑↓, copy or delete.
* **Photos**: *Upload / Replace photo*. Large photos are resized in the browser (max 1800 px) before upload.
* Nothing is live until you click **Publish changes**. The site updates about 1–2 minutes later.
* **Backup** downloads all content as JSON. **Restore** loads it back (publish to apply).
* If two admins publish at once, the second one is told to reload, so nobody overwrites anyone.

## Things to replace before launch

All of these are editable in the admin panel:

- [ ] **Leadership:** real names, roles, "Lion since" years, bios and portraits. The current entries are placeholders.
- [ ] **Sample photos:** hero, page banners, projects, timeline, leaders and memory wall currently use free stock photos from Unsplash (Unsplash License, loaded from unsplash.com) as samples. Replace them with the club's own photos via the admin panel (each photo field has *Replace photo*). If a stock photo can't load, the site automatically shows an illustrated placeholder instead.
- [ ] **Leader portraits:** the sample portraits are stock models, not club members.
- [ ] **Club email / phone**, plus Instagram / YouTube / WhatsApp links if you have them (only filled links show).
- [ ] **Impact numbers:** checked and updated. They come from the club's e-clubhouse page and Lions International facts.
- [ ] **Hero background photo** (optional): a strong club photo looks great behind the hero.
- [ ] **Emblem:** the site uses a stylised gold "L" emblem. To use the official Lions International logo, follow LCI's brand guidelines.

## Local preview (no install needed)

```bash
node dev-server.js        # http://localhost:4280   (admin at /admin/, auto-signed-in, saves to local files)
node api/test/api.test.js # API tests (auth, validation, ACS email signing)
```
For full cloud emulation you can use the official SWA CLI: `npx @azure/static-web-apps-cli start src --api-location api`.

## Project structure

```
src/                     static site (deployed as-is)
  index.html …           one HTML shell per page (content rendered from data/content.json)
  js/site.js             loader, navigation, page renderers, animations, forms
  js/admin.js            admin CMS
  css/site.css, admin.css
  data/content.json      ALL site content
  images/placeholders/   illustrated placeholders · images/uploads/ (admin uploads)
  staticwebapp.config.json  routes, auth protection for /admin and /api/manage, 404
api/                     Azure Functions (Node 20, v4 model)
  src/functions/contact.js   contact + membership emails
  src/functions/manage.js    admin: me / content / upload
  src/lib/                   auth allow-list, GitHub store, ACS email (REST, no SDK)
.github/workflows/       deploy to Azure Static Web Apps
dev-server.js            zero-dependency local preview
```

Accessibility and performance: honours *reduced motion*, keyboard-friendly modals and lightbox, lazy-loaded images,
and particle animations that pause when off-screen. There's no framework and no build step.

## Design: "The light we pass on"

Light, warm theme (cream paper, Lions navy and gold, a coral heart accent) with Fraunces, Plus Jakarta Sans and Caveat (hand-written notes) from Google Fonts.

- **Opening animation (home page, once per visit):** a traditional Sri Lankan clay lamp is lit, its flame travels to Colombo on a map of Sri Lanka made of tiny lights, and the light spreads across the whole island ("One light, passed from hand to hand"), before the club name appears and the page opens through an iris. Add `?intro` to the URL to replay it. Visitors who prefer reduced motion skip it automatically.
- **Signature touches:** hand-drawn gold underlines, a "golden thread" timeline that fills as you scroll (Our Story), a pinned polaroid memory wall with a lightbox, arch-framed leader portraits with "A proud Lion from …", project stories that open in a pop-up, drifting hearts on the call-to-action, counters, page fade transitions.
- **Photos:** sample photos are free Unsplash images (Unsplash License). Replace them with real club photos in the admin. If any photo can't load, a warm illustrated card is shown instead, so the layout never breaks.
