# SDK release procedure

This repository is the reviewed portable SDK export. Keep source provenance and file hashes intact. Do not hand-edit generated SDK files without producing a new reviewed manifest from the authoritative authoring source.

1. Import the complete, clean, versioned SDK export, including the optional local TypeScript compiler and its notices.
2. Verify `KIT-MANIFEST.json`, run the SDK from a clean directory, and exercise the compatible server and authorization page before tagging.
3. Commit the export. Tag the same version as `package.json` and `KIT-MANIFEST.json`, for example `v2.1.0`.
4. The Release SDK workflow checks every file hash, source SHA and version, creates a deterministic archive, and publishes a prerelease. It refuses to overwrite an existing release. Keep the workflow run and downloaded checksums as evidence.
5. After a real user approves OAuth and the CLI uploads, reads the owned library, opens the game and checks recommendation eligibility, record that result in the release notes and promote the existing prerelease. Do not replace its tag or artifacts.

`node tools/release.mjs` performs the same package verification locally. It normalizes the gzip operating system byte to the Unix value used by the release runner. Compare the archive directly with the downloaded artifact when checking a rebuild. It writes new output files under `dist/` and refuses to overwrite them. No npm registry publication is implied by a GitHub release.
