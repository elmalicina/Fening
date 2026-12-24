---
type: Decision
title: Sign-up with a username, forgot password and the Profile tab
description: Users sign up with a username (not unique, kept in Supabase user metadata), reset a forgotten password and change their username on a Profile page. There is no Google sign-in, on purpose.
source: ["user approval and manual tests, 2026-12-21 and 2026-12-22", "pull request #38 merged, git log, 2026-12-22", "real-Chrome tests of the built pages, 2026-12-22", "Google button removed at the user's request, 2026-12-24", "forgot-password tried end to end by the user, 2026-12-24", "src/pages/SignUp.tsx, Login.tsx, ForgotPassword.tsx, ResetPassword.tsx, Profile.tsx"]
verified: 2026-12-24
timestamp: 2026-12-24
tags: [auth, accounts, profile, supabase, decision]
---
# Sign-up with a username, forgot password and the Profile tab

- **Username.** The sign-up form asks for a username, an email, a password and the password again. A username has 3 to 30 characters: letters, numbers, dots, underscores and dashes (`validateUsername`). It is **not unique** (the user's choice), and it is kept in the Supabase login (`user_metadata.username`), so there is no database change. The screen name shown is `displayName()`: the username, else the name from an old Google login (kept as a fallback, harmless), else the email.
- **Never use the username or any `user_metadata` for permissions.** A User can edit it. Roles stay in `profiles.role` ([RLS checklist](../process/rls-checklist.md)).
- **Messages while typing.** The sign-up, login and password forms show what is wrong while the User types (after the first key press), not only after the button is clicked. Each password box has a Show/Hide button (`PasswordField`).
- **Login** takes an email and a password. The error says what happened (`loginErrorMessage`): wrong email or password, email not confirmed, too many attempts. It **cannot say which of email and password is wrong**: Supabase gives the same answer on purpose, so nobody can find out which emails have an account. (Sign-up still says when an email is taken, an accepted choice noted in the RLS checklist.)
- **Forgot password.** `/forgot-password` sends a reset link and always answers "If an account exists…". The link opens `/reset-password`, where the User chooses a new password. Without a valid link the page says "Link not valid".
- **Profile tab, `/profile`** (logged in): the name and email, "change username" (live checks, the button is off while the value is invalid or unchanged), and "Log out". The Home page keeps its "Log out" link.
- **No profile picture.** One was built and then removed at the user's request; nothing for it exists in the database or storage.
- **No "Continue with Google".** A button was built (#38) and then removed on 2026-12-24 at the user's request: Fening is a demo, Google needs a Cloud project, a consent screen and test users, and a teammate's Google account was blocked for lack of 2-step verification. `GoogleButton.tsx` and its messages are gone. It can come back after the MVP ([requirements](../project/requirements.md)).
- **Settings in Supabase, not in the code** (an organization Owner or Administrator must set them; a normal member sees "You need additional permissions"). Done and tried on 2026-12-24: Authentication, URL Configuration, Site URL `http://localhost:5173` and Redirect URL `http://localhost:5173/reset-password`. When the real site address exists, add it to both. Supabase's own email service sends only a few emails per hour, and "Confirm email" is on, so sign-up sends a confirmation email.
- **Tested by the user on 2026-12-24:** "Forgot your password?", the email, the link, a new password and a login with it all work. Known quirk: if a second Fening tab is open with another login, `/reset-password` can show "Auth session missing!"; in a clean window it works. Not changed.
- **Where it lives.** `src/pages/SignUp.tsx`, `Login.tsx`, `ForgotPassword.tsx`, `ResetPassword.tsx`, `Profile.tsx`; `src/components/PasswordField.tsx`; `src/lib/validation.ts` (username), `authMessages.ts`, `displayName.ts` (pure, tested); routes in `src/App.tsx`; the "Profile" item in `AppLayout.tsx`.
