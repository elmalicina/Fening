# 03: Sign up, log in, log out, with roles

**What to build:** A visitor can create an account with email and password, log in and log out. Every account has a role (user or admin). The app has real page addresses (React Router), login and sign-up pages, and an Admin-only page that Users and Guests cannot open. The team can make someone an Admin directly in the database.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Sign up, log in and log out work with Supabase Auth (email and password)
- [ ] Each new account automatically gets a profile with role "user"
- [ ] A User cannot change their own role; an Admin role can only be set in the database
- [ ] An Admin-only placeholder page is reachable by Admins and redirects others
- [ ] RLS protects profiles: a User reads only their own profile
- [ ] A written RLS checklist is started in the wiki, with rows for profiles; later tickets add their rows
- [ ] The layout is mobile-first and the interface is in English
