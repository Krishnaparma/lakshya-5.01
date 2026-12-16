# Lakshya AI

**Explore careers. Close skill gaps. Get job-ready.**

Lakshya AI helps students compare public GitHub projects with cached role guides, build a portfolio, find hackathon links in Telegram, track progress and prepare a job-ready resume.

## Screenshots

| Desktop | Mobile |
| --- | --- |
| ![Lakshya AI desktop screenshot](screenshots/desktop.png) | ![Lakshya AI mobile screenshot](screenshots/mobile.png) |

## Features

- Four-slide onboarding with Skip / Back / Next. Completion is stored in the signed-in account; an unsigned visitor's tutorial choice is kept only as a local preference.
- Option-only career assistant: Field → Role → Level → cached guide, suggested learning order, project ideas and resources. No free-text prompt and no live AI guesses.
- Public GitHub analysis with approximate skills that students can confirm or edit, plus a role-guide match score.
- Fifteen role-tagged project briefs, a student portfolio, screenshot / link fields, review-request workflow and a review rubric.
- Hackathons page with a prominent Lakshya AI Telegram join button. **Current hackathon registration links and updates are shared in Telegram:** [t.me/sankalplakshyaAi](https://t.me/sankalplakshyaAi). No unverified event schedule or invented win cards are bundled.
- Profile, education, CGPA, skills, certificates, goals, optional APAAR / ABC ID, public/private portfolio preference and profile completion.
- Resume builder with a role skill-gap box, match percentage and print-to-PDF export. Only reviewed projects should receive a Verified badge.
- Community directory reads only portfolios explicitly shared by students through the public-profile collection; no sample student profiles are included.
- English / Hindi UI, feedback form, Privacy Policy and administrator pages for role / hackathon content.

## Tech stack

- React 18, Vite, React Router
- Tailwind CSS v4
- Firebase Authentication, Cloud Firestore and Firebase Storage
- Static JSON role, chatbot, hackathon and project data
- GitHub public REST API
- Vercel SPA deployment (`vercel.json` rewrite included)

## Project layout

```text
/data                         role, chatbot, hackathon and project JSON
  /postings                   offline source archive instructions + template
/src
  App.jsx
  store.jsx
  i18n.jsx
  /components                 Navbar, Footer, onboarding, shared UI
  /pages                     Home, Career Guide, Profile Match, Projects, etc.
  /services                  Firebase, GitHub API, image storage
/scripts                      offline job-posting aggregation utility
/screenshots                  desktop.png and mobile.png
firestore.rules
storage.rules
vercel.json
```

React source is under `src/components` and `src/pages`; `/data` is at the project root.

## Run locally

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

## Configure Firebase

Account sign-in, private profile storage, public portfolios, admin content updates and image uploads require Firebase configuration. **There is no sample-account or local demo-authentication mode.** Without Firebase credentials, public informational pages remain viewable, while account services display a setup notice and do not store private profile data locally.

1. Create a Firebase project. Enable Email/Password and Google providers in Authentication.
2. Create a Cloud Firestore database and Storage bucket.
3. Copy `.env.example` to `.env` and set every `VITE_FIREBASE_*` value.
4. Apply `firestore.rules` and `storage.rules`; add authorized domains for Google sign-in.
5. Set the Firebase custom claim `admin: true` on trusted administrators. Set `VITE_ADMIN_EMAILS` to the matching administrator email(s) to show the Admin UI; the email list is only a UI gate, while Firestore rules enforce writes.
6. Deploy with those environment variables.

Private account information is stored in each user's `users/{uid}` document. If a student chooses a public portfolio, a separate `publicProfiles/{uid}` document contains only name, headline, college, GitHub link, skills and portfolio project details. Email, phone, CGPA and APAAR / ABC ID are not published there.

The current review workflow is tied to project state and is not an independently tamper-proof credential ledger. Before using Verified badges as a formal recruiter credential, move review status to a trusted admin-only collection or Cloud Function and enforce it through security rules.

## GitHub API

Profile Match reads public GitHub data only. It can work without a token for light use. `VITE_GITHUB_TOKEN` can increase rate limits, but every `VITE_` variable is exposed in browser code; never put a privileged token there. For authenticated GitHub access, use a server-side OAuth/token flow.

## Career guides and source verification

The career assistant is JSON-only at runtime. The bundled role lists are **draft study guides**; archived posting URLs and reviewed skill-extraction counts are not yet attached, so the interface does not claim that these lists are frequency-verified. Each result marks this source status.

To publish a verified refresh every 2–3 months:

1. Collect 10–15 public postings per role from Naukri, LinkedIn and company career pages, respecting each site's terms.
2. Use an AI tool offline to extract skills, then human-review the extraction and record the source URL, company and posting date.
3. Fill `data/postings/postings.json` using `data/postings/template.json`.
4. Run `npm run data:roles -- data/postings/postings.json --date YYYY-MM`.
5. Review and commit `data/roles.json`. The script counts skills per posting: must-have at ≥60%, good-to-have at ≥20% and <60%; it also records the source list and frequency table.

The current hackathon list is intentionally empty. Visitors should use the Telegram group for current registration links, dates and eligibility; event details can also be added by an authorised administrator after checking the organiser's official page.

## Deploy to Vercel

1. Push the project to a GitHub repository and import it into Vercel.
2. Use build command `npm run build` and output directory `dist`.
3. Add Firebase environment variables in Vercel if account services are needed. `vercel.json` routes app paths back to `index.html` for React Router.

## Deploy to GitHub Pages

The GitHub Actions workflow builds and deploys this app when changes are pushed to `main`. For the `lakshya-5.0` repository, it sets the Vite base path and copies `index.html` to `404.html` so React Router paths continue to load on refresh. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**. Account features need Firebase values added as repository Actions variables before building; without them, account services show the setup notice.

A GitHub profile README template is in [`PROFILE_README.md`](PROFILE_README.md). Replace `[Your Name]` and copy the file into a GitHub profile repository if desired.
