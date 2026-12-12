# YGX GROUP

A bilingual, responsive corporate ecosystem and building-management web app. The site uses Next.js static export for GitHub Pages; the original `index.html` remains available for direct static preview.

## Features

- English and Mongolian interface with centralized translations.
- Corporate ecosystem directory, profiles, divisions, and searchable management records.
- Three headquarters with 400 above-ground floors and 19 basement floors, generated as unassigned records.
- Floor explorer and administrator editor with save, edit, clear, cancel, empty/assigned filters, and validation.
- Interactive procedural canvas building visualization with rotation, zoom, section view, and selected-floor highlighting.
- The building renderer is a procedural massing concept; detailed architectural 3D assets and gallery images remain to be added.
- Dashboard statistics calculated from the records currently stored in the browser.
- Local persistence via `localStorage`. Changes are stored only in this browser and do not synchronize across users or devices.

## Run locally

Install and start Next.js:

```sh
npm ci
npm run dev
```

Open `http://localhost:3000/YGX-GROUP/`.

To build the GitHub Pages static export:

```sh
npm ci
npm run build
```

The static site is written to `out/`. The project pages base path is `/YGX-GROUP`, and Next image optimization is disabled for static hosting.

## GitHub Pages deployment

The workflow at `.github/workflows/deploy.yml` builds and deploys `out/` when commits are pushed to `main`. In the repository's **Settings → Pages**, set the build and deployment source to **GitHub Actions**. The workflow deployment must complete successfully before the published URL is available: https://kkun-nmn.github.io/YGX-GROUP/.

## Floor data integrity

On a new browser profile all floor assignment fields, including facilities and interior images, are empty. Building identity, location, floor number, and floor type are the only initial floor details. Administrator edits are saved locally; clearing a floor restores its original empty state.

## Data and privacy

The admin login asks the first-time administrator to create an access code; no code is preconfigured or included in the repository. A salted PBKDF2 hash is stored in this browser, and login sessions last for the current browser tab. If you forget the code, reset this browser's administrator setup from the login screen; existing management records remain.

This client-side login is for prototype testing, not production security. Browser `localStorage` changes stay on the device and do not synchronize across users or devices. Do not enter confidential data; use server-side authentication and shared storage for production.
