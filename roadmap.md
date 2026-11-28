# VitaVoice: remove authentication

Preserve the existing UI, speech, tracking, history, analytics, recommendations, languages, and responsive design.

- [ ] Audit all authentication, routing, persistence, and AI recommendation paths.
- [ ] Remove login/signup/reset UI, routes, guards, redirects, and sign-out controls.
- [ ] Make Get Started and every dashboard URL open directly, including after refresh.
- [ ] Keep food, activity, profile, history, and settings durable without an account; use private browser storage when Cloud requires authentication.
- [ ] Keep AI recommendations functional without exposing private credentials.
- [ ] Update focused tests for public routing and account-free persistence.
- [ ] Verify Get Started, direct dashboard URLs, refresh, navigation, local persistence, and the existing test suite.
