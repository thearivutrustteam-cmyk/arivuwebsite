# Arivu ID pilot: activation checklist

The public membership page is committed to main, but registration is intentionally disabled in arivu-id-config.js.

1. Create an Arivu-owned Supabase project and apply supabase/arivu-id.sql once. Use a fresh project or review naming/policy conflicts first.
2. Configure email confirmation, password recovery, HTTPS site URL and exact redirect URL https://thearivuinitiative.org/arivu-id.html, strong password policy, rate limits, CAPTCHA and production SMTP. The form currently needs CAPTCHA integration if CAPTCHA is enabled.
3. Provision staff by inserting verified staff auth UUIDs into public.arivu_staff from the trusted SQL console only. Never expose a service-role or secret key in the website.
4. Review child privacy, parent/guardian consent where necessary, retention, deletion, storage quotas and abuse reporting before collecting real data. Staff approval is a pilot workflow, not a substitute for privacy safeguards. Add translations for Tamil and Sinhala.
5. Test using two unrelated student accounts and one staff account: email confirmation, password reset, pending state, expired/reused pairing codes, access to another user's notes/files denied, suspension, sign-out and browser history on a guest PC, and loss of internet. Test quota limits and safe file downloads. No real student data during testing.
6. Put only the public project URL and browser publishable/anon key into arivu-id-config.js. Enable registration only after the checks pass. Use a maintained/pinned reviewed client dependency; the current pilot loads a pinned version from a CDN.
7. On Mint, open the page in Firefox from a temporary guest session. Students can manually upload work or save notes. This is not a Linux login integration, automatic Kolibri progress sync or offline file synchronization. Keep staff OS login and guest sessions separate.

To suspend a member, trusted staff with database access can update the member state to suspended. Account deletion must include private storage objects before removing the auth user. Establish a documented recovery and deletion procedure before launch.
