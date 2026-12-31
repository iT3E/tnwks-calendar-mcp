# Changelog

Notable changes to this repository, newest first. Each PR adds a Changie
fragment under `.changes/unreleased/`; merging to `main` releases them.

## v0.4.0 - 2026-12-31

### Changed

* Node 26.15.1

## v0.3.0 - 2026-12-30

### Changed

* Dependency updates, and a change of the Dockerfile goes to the model review

## v0.2.1 - 2026-12-25

### Fixed

* Dependency updates: fix(node): update prettier to 3.10.3 (#7)

## v0.2.0 - 2026-12-21

### Added

* A tier file for the merge check and a CODEOWNERS file with the same owner-only paths, so that the reviewer App can review the agent pull requests here and a review ruleset can require the review of the owner on those paths (design 0011 of tnwks-coe).

## v0.1.1 - 2026-12-19

### Fixed

* Release: the caller passes RELEASE_APP_PRIVATE_KEY by name again, so the release job in the environment release gets its key.

### Security

* The release job takes RELEASE_APP_PRIVATE_KEY from the environment release, which deploys from main only, instead of a repository secret (github-workflows v1.17.0).

## v0.1.0 - 2026-12-08

### Added

* The image of google-calendar-mcp v2.8.1, served over Streamable HTTP with the 8 tools of the household calendar route, and its image test.
