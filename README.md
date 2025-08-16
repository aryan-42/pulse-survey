# Pulse Survey (Firebase)

Mobile-first pulse survey with Yes/No, roll capture, multiple admins, and pending calculation.
- Public route: `/s/:taskId` (or `/s/current`) for respondents
- Admin route: `/admin` (Google or email-link sign-in + admin claim)
- Firestore collections: `participants`, `tasks`, `responses`, `invites`
- Firebase Hosting + Functions (admin invite -> custom claim)

## Quick Start
1) `cp .env.example .env.local` and paste Firebase web config.
2) `npm i`
3) `npm run dev`
4) `firebase login` and `firebase init` (Hosting, Firestore, Functions)
5) `firebase deploy`
