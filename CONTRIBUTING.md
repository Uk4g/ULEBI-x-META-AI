# Contributing to Ulebi

Thanks for helping improve Ulebi. Contributions should keep the app useful as
a nurse-support and handoff prototype without presenting it as a diagnostic or
treatment tool. The nurse remains responsible for care decisions.

## Before you start

- Use **Node.js 24.22.1 or later**. Node 20 or later is a general baseline, but
  the app's `engines` field in [`app/package.json`](app/package.json) currently
  requires `>=24.22.1`.
- Use **pnpm 9, 10, or 11**, also as declared in `app/package.json`.
- Read the [README](README.md) and the
  [self-host guide](docs/SELF-HOST.md). The detailed setup instructions are in
  [`docs/SETUP-GUIDE.md`](docs/SETUP-GUIDE.md); there is no `docs/SETUP.md` in
  the repository.

## Set up the app

From the repository root:

```bash
cd app
cp .env.example .env
pnpm install
```

Edit `app/.env` locally as needed. The Meta credential variable is named
`META_API_KEY`. Keep its value out of source control, terminal recordings,
screenshots, issues, and pull requests. Never commit `.env` or any other
credentials. `.env` is ignored by Git; `.env.example` is the tracked template.

For a first local run, set `PAYLOAD_SECRET` and an absolute `DATABASE_URL` in
`.env`, then load the file for the Payload migration command:

```bash
set -a
. ./.env
set +a
pnpm payload migrate
pnpm dev
```

The migration is for the initial database setup. See
[`docs/SELF-HOST.md`](docs/SELF-HOST.md) for deployment and persistent-storage
details. Use fictional data only; do not put real patient information in local
fixtures, screenshots, logs, or test reports.

## Run the available checks

Run commands from `app/` after installing dependencies:

```bash
pnpm test
```

This runs `node scripts/test.mjs`, the repository's offline unit-test runner.
It uses Node's built-in test runner and does not require the database, network,
or a Next.js build.

Format changed app files with:

```bash
pnpm format
```

This runs Oxfmt and may update files, so inspect the resulting diff. There is
no dedicated format-check, lint, or type-check script in `app/package.json`.
Do not report one as passing if it was not run. For changes that affect the
app's production build, also consider `pnpm build`.

## Branches and commits

Start from an up-to-date `main` branch and use a short, descriptive branch name,
for example `docs/contributing-guide` or `fix/room-filter`. Keep each change
focused.

Use a concise commit subject with a conventional type prefix, such as
`docs: clarify local setup` or `fix: handle empty transcript`. The recent
repository history uses the `docs:` prefix for documentation changes.

## Open a pull request

- Open one pull request against `main` for a focused change. Use a clear title
  that describes the outcome.
- Fill in the repository's
  [pull request template](.github/pull_request_template.md): summarize the
  change, report the exact validation commands and whether each passed, and
  complete the safety and privacy checklist.
- The current template includes legacy Python validation commands. This
  repository's runnable app and test setup are Node-based; report the actual
  applicable commands above, and clearly note any template check that does not
  apply instead of claiming it passed.
- Include screenshots only when useful, and ensure they contain no real
  patient data, credentials, or API keys.
- Call out changes to alerts, triage order, handoff wording, data handling, or
  human-oversight behavior prominently in the PR description.

## Safety-critical reports

Do not report a safety-critical issue in a public issue or pull request. Use
GitHub's private vulnerability reporting for this repository if it is enabled.
If it is unavailable, contact a repository maintainer privately to arrange a
safe reporting channel before sharing details. Include the affected behavior,
impact, and steps to reproduce using fictional data only. Do not include
patient-identifying information, credentials, API keys, or sensitive media.

## Review expectations

Reviewers should check that a change:

- preserves nurse oversight and does not imply diagnosis, treatment, or
  autonomous care decisions;
- handles failures and uncertainty honestly, especially around alerts and
  handoffs;
- minimizes sensitive data collection, storage, and exposure;
- includes focused tests for behavior changes and documents the commands run;
- stays within the stated scope and explains any safety-relevant behavior
  changes.

Address review feedback with a follow-up commit or an updated commit on the
same pull request, and keep the PR description and validation results current.
