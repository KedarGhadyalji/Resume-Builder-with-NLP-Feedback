# Security report

30 December 2026. A review of the source code plus automated tests by the same author. It is **not**
a penetration test or an independent audit, and nothing has been tested on a live deployment.

## Fixed

| Severity | Weakness | Fix | Evidence |
|---|---|---|---|
| High | Week-long tokens, no logout | 15-minute tokens, rotating refresh, server sessions | `session.test.js` |
| High | No password recovery | Two security questions, single-use reset, lockout | `recovery.test.js` |
| High | No limits on sign-in or AI use | Limits per address and per account | `rate-limit.test.js`, `account.test.js` |
| High | Model output could set a resume's owner | Only content fields are accepted | `ai.test.js` |
| Medium | Open CORS, raw error text | Allow-list, one error format | `security-negative.test.js` |
| Medium | Images from any site, unchecked uploads | Image host only, contents checked | `input-hardening.test.js` |
| Medium | No browser security headers | CSP, HSTS, framing and referrer rules | `security-gaps.browser.test.js` |
| Medium | No way to delete or export data | Both on the Account page | `data.test.js` |

## Remaining risks

| Severity | Risk | Note |
|---|---|---|
| Medium | Security answers can be guessed or researched | Weaker than email recovery |
| Medium | A script injection (XSS) could copy the refresh token from browser storage | The CSP lowers the chance |
| Low | Sign-up reveals whether an email is taken | No email verification |
| Low | Someone who knows an email can pause its sign-in or recovery for 15 minutes | Price of per-account limits |
| Low | Rate limits reset on restart and are per server | Use a shared store before adding servers |
| Low | AI consent is remembered by the browser only | The server does not record it |
| Low | Photos uploaded before deletion support are not removed automatically | Remove in ImageKit |

## Not verified

- Behaviour on Vercel, Render and Atlas, including `TRUST_PROXY` and the deployed headers.
- Automated tests replace the database, image host and AI provider with stand-ins.
- Long resumes: a three-page sample printed unclipped in Chromium with the default template.
  Other browsers and templates were not checked, and an entry can split across pages.
