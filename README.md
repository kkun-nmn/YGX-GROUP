# YGX GROUP

A bilingual, responsive corporate ecosystem and building-management web app. The site uses Next.js static export for GitHub Pages; the original `index.html` remains available for direct static preview.

## Features

- English and Mongolian interface with centralized translations.
- Corporate ecosystem directory, profiles, divisions, and searchable management records.
- Education division with exactly five editable placeholder school profiles (two private, three public), public profiles, and a browser-local application preview.
- School-scoped dashboards for admissions, students, staff, academics, facilities, communications, tuition/finance, reports, access roles, and audit history. All student, applicant, and finance records start empty.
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

## Education prototype and privacy

The Education division starts with five clearly identified editable placeholders; they are not real schools. No school logo, director, student, teacher, applicant, tuition, payment, or financial information is prefilled. Public-school fees remain unconfigured until an administrator enters a policy based on applicable rules and the school's actual terms. Public school profiles do not display student counts, director details, or finance records.

Super administrators can create school-scoped administrator, admissions, teacher, and finance access codes from **Admin → Education → select a school → Access & roles**. Access is enforced only by the browser app and local storage, so this is not production authorization. The public application preview writes into the same browser's local records and is not a secure or shared submission service. Never enter real personal, student, or financial data until server-side authentication, authorization, encrypted storage, and a secure application backend are configured.
