# Threat model

From a reading of the source code. No penetration test has been done.

## What we protect
- Accounts: password hashes and session tokens.
- Resume data: name, email, phone, location, work and education history, photo.
- Server secrets and the AI quota.

## Trust boundaries
| Boundary | What crosses it |
|---|---|
| Browser to API | Credentials, resume data, uploads (all untrusted) |
| API to MongoDB | All stored data |
| API to analyzer | Resume text, protected by a shared key |
| API to AI provider | Resume text leaves our systems |
| API to ImageKit | Profile photos |
| Public resume link | Anyone with the link sees the resume, including contact details |

## Findings
"Proven" means a test in `backend/tests/security-gaps.*.test.js` demonstrates it.

| ID | Severity | Threat | Proven | Planned fix |
|---|---|---|---|---|
| S-01 | High | A stolen token works for 7 days | Fixed | 15-minute access token, rotating refresh token |
| S-02 | High | No server-side logout or revocation | Fixed | Sessions stored on the server, with logout |
| S-03 | High | A forgotten password cannot be recovered | Fixed | Two security questions, per-account lockout |
| S-04 | Medium | Login timing reveals whether an email is registered | Fixed | Unknown emails cost a password comparison too; sign-in is throttled per account |
| S-05 | Medium | A resume image can be any URL (tracking pixel) | Fixed | Only images on the image host are accepted |
| S-06 | Medium | The frontend sends no security headers | Fixed | Security headers in `frontend/vercel.json`; check them after deploying |
| S-07 | Medium | No account deletion or data export | Fixed | Delete account and data export. Photos uploaded before this change are removed by hand |
| S-08 | Medium | No security event logging | Fixed | Security events logged as JSON without passwords, emails or tokens |
| S-09 | Medium | CI has no dependency audit or secret scan | Fixed | Dependency audits, CodeQL and a secret scan |
| S-10 | Low | Uploads are checked by declared type only | Fixed | File contents are checked |
| S-11 | Low | No cap on resumes per user | Fixed | 50 resumes per account |
| S-12 | Low | Registration says when an email is taken | No | Accepted: there is no email verification |

## Controls
| Class | Controls |
|---|---|
| Mandatory | S-01 to S-06 (S-01 to S-04 done) |
| Recommended | S-07 to S-11 |
| Not applicable | Email verification and email reset (no email service), CSRF tokens (tokens are sent in a header, not a cookie; revisit if cookies are added), card data rules (no payments) |

## Residual risks
- Security answers can be guessed or researched. This is weaker than email or recovery codes.
- Someone who knows an email can lock that account's recovery for 15 minutes at a time.
- Someone who knows an email can block its sign-in for 15 minutes by failing 10 times.
- Older accounts without security questions cannot recover until they set them on the Account page.
- The refresh token is kept in browser storage, so a script injection (XSS) could copy it. Reuse ends the session, but only once the real user refreshes.
- Short tokens do not stop a script injection (XSS) from acting while the page is open.
- Rate limits are kept in memory and reset on restart.

## Privacy
The privacy page is written with India's DPDP Act in mind. This is not legal advice
and no compliance is claimed.

## How the tests work
The gap tests use Jest's `test.failing`: they pass while the weakness exists. Once a fix lands,
the test starts failing, and you change `test.failing` to `test`.
