# Security Policy

## Sandboxing Model for `/lab` Experiments

All community-submitted HTML/JS experiments under `apps/web/public/labs/` are treated as untrusted client code:

- Rendered strictly inside `<iframe sandbox="allow-scripts">` (never `allow-same-origin`).
- Served with HTTP `Content-Security-Policy: sandbox allow-scripts; default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:; connect-src 'self';`.
- CI blocks external CDN script/stylesheet references and enforces a 5 MB per-lab cap.

## Reporting a Vulnerability

Please do not open a public GitHub issue for security vulnerabilities. Use GitHub Private Vulnerability Reporting (Security Advisories) on this repository so maintainers can coordinate a fix before public disclosure.
