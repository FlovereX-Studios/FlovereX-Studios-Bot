<!--
 floverexstudiosdiscordbot
 
 Copyright 2026 FlovereX Studios All Right Reserved
 
 You are strictly prohibited from:
 
 Copying or redistributing this code.
 Using this code in your own projects (private or commercial).
 Modifying this code and claiming it as your own.
 Permission to use this software is granted only to specific clients under a written contract.
 
 To purchase a license or host this bot, contact FlovereX Studios at: hello@floverex.dev.
-->

# Security Policy

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| Current production branch | :white_check_mark: Yes |

## Reporting a Vulnerability

FlovereX Studios takes the security of the FlovereX Bot seriously. If you discover a security vulnerability in this codebase, please report it to us responsibly instead of creating a public GitHub issue.

**How to Report:**
Please send an email to: **security@floverex.dev**

Please include:
1.  A description of the vulnerability.
2.  Steps to reproduce the issue (if possible).
3.  The affected service (Bot, API, Dashboard, or Worker).

**What happens next?**
1.  We will acknowledge receipt of your report within 48 hours.
2.  We will investigate the issue and validate the vulnerability.
3.  We will release a patch as quickly as possible.
4.  We will credit you for the discovery (if you wish).

**Please do not:**
- Do not take advantage of the vulnerability.
- Do not publicly disclose the vulnerability until it has been patched.
- Do not use automated scanners against our live production instances.

## Security Best Practices

While the source code is available for transparency, we adhere to strict security practices:

*   **Secrets Management:** API keys, tokens, and database credentials are **never** committed to this repository. They are stored in environment variables (`.env`).
*   **Dependencies:** We regularly audit `npm` packages to ensure we are using secure, up-to-date versions.
*   **Access Control:** Access to deploy or modify production infrastructure is strictly limited to authorized FlovereX Studios developers.
```