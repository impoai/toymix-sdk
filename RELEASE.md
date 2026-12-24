Toymix SDK 2.1.0 provides a portable compiler, local preview, TypeScript checker, full 2D campaign example, plain creation-agent instructions and a scoped OAuth publication command. No private source repository or installed Skill is required.

The distributable version is 2.1.0. Games retain exact SDK profiles through 2.0. The current compatible Toymix host is 2.1 (revision 8). This release adds no in-game host API. Creator grants cannot access Toymix internal AI or other accounts.

Download the archive and `SHA256SUMS`, verify and extract, then read `QUICKSTART.md`. The archive includes all required local files, dependency notices and a file-hash manifest with source provenance. Creator publication retains the existing 8 MiB cap and private-game visibility rules.

Validation completed: isolated SDK init/check/preview/pack/export/reimport, complete example compilation, compiler and host tests, real HTTP/PostgreSQL publication with synthetic consent, lost-response deduplication, expiry, revocation and account isolation. Interactive user OAuth acceptance is pending. Synthetic consent is not live user acceptance. This candidate remains a prerelease until that acceptance is recorded. Codex exercised the tools; Claude Code and WorkBuddy have not been exercised in this release.
