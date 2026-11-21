# Security policy

## Supported versions

| Version | Status                                                               |
| ------- | -------------------------------------------------------------------- |
| 4.x     | In development on the `v4-rewrite` branch. Not released yet.         |
| 3.x     | Supported. Security fixes continue for 12 months after 4.0 is released. |
| < 3.0   | Not supported.                                                       |

## Reporting a vulnerability

Please **don't** open a public issue for a security problem.

Report it privately through GitHub: open the repository's **Security** tab and choose **Report a vulnerability**. Include the version, the steps to reproduce and, if you can, a small example.

A fix is released before the problem is described publicly. A GitHub security advisory follows the release.

## What this package promises

- No third-party runtime dependencies.
- No network calls, telemetry, cookies or tracking.
- No `eval`, no `new Function` and no injected `<script>` or `<style>` tags.
- Cell values, titles and messages are rendered as text, never as HTML.
- Releases are published from CI only, with npm provenance.
