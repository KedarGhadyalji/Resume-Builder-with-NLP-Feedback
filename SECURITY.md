# Security

## Reporting a problem
Please do not open a public issue for a vulnerability. Use GitHub's private reporting:
repository **Security** tab, then **Report a vulnerability**. Include the steps to reproduce.
This is a portfolio project with no guaranteed response time.

## Status
In place: input validation, ownership checks, CORS allow-list, rate limits, HS256-only tokens,
upload size and type limits, errors that hide internals.

Known gaps and planned fixes are listed in [docs/THREAT_MODEL.md](docs/THREAT_MODEL.md).
No penetration test has been done.
