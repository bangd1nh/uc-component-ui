# uc-component-ui

pnpm workspace for UI packages shared by the UC Talent web apps. Published privately to the GCP Artifact
Registry (scope `@uc`, same registry as `@uc/auth-ui` in `uc-identity`).

| Package | Purpose | Used by |
| ------- | ------- | ------- |
| `packages/interview-calendar` (`@uc/interview-calendar`) | Week calendar + interview-slot helpers | `uc-ats-react-app` (HR schedule modal), `uc-frontend-nextjs-v1` (candidate page `/interview/[token]`) |

## Develop

```bash
pnpm install
pnpm -F @uc/interview-calendar test      # vitest (jsdom)
pnpm -F @uc/interview-calendar typecheck
pnpm -F @uc/interview-calendar build     # dist/: ESM + CJS bundle + .d.ts
```

## Publish

### First release (`@uc/interview-calendar@0.1.0`) — manual, from a machine with gcloud

The apps already depend on `0.1.0`, so publish the version in `package.json` as is (no changeset bump).
Needs `gcloud` logged in with an account that has the **Artifact Registry Writer** role on project `uctalent-dev`.

```bash
git clone git@github.com:bangd1nh/uc-component-ui.git && cd uc-component-ui
pnpm install && pnpm -F @uc/interview-calendar build

REG=https://asia-southeast1-npm.pkg.dev/uctalent-dev/uc-talents-dev-npm/
printf '@uc:registry=%s\n//%s:_authToken=%s\n' "$REG" "${REG#https://}" "$(gcloud auth print-access-token)" > /tmp/uc-npmrc
NPM_CONFIG_USERCONFIG=/tmp/uc-npmrc pnpm -F @uc/interview-calendar publish --no-git-checks
rm /tmp/uc-npmrc
```

Check: `npm view @uc/interview-calendar version` (with an `.npmrc` that can read the registry) prints `0.1.0`.
The access token from `gcloud auth print-access-token` lives about one hour, so it is created right before publishing.

### Later releases — CI

1. `pnpm changeset` (pick the package and bump), commit the generated file in the PR.
2. After merge, `pnpm version-packages`, commit, tag `vX.Y.Z` and push the tag. `.github/workflows/publish.yml`
   builds, tests and runs `changeset publish` (manual run with `dry_run=true` only builds and tests).
3. Apps then bump `@uc/interview-calendar` in their `package.json`.

Secrets and variables the GitHub repo needs (same names as `uc-identity`):

- secret `GCP_ARTIFACT_REGISTRY_TOKEN`: written into `.npmrc` as `_authToken`, i.e. a Google OAuth access token
  with writer access to the Artifact Registry repo. Such a token expires after about one hour, so a static secret
  only works if it is refreshed before each release. Long term, switch `publish.yml` to Workload Identity Federation
  (`google-github-actions/auth`) or to a service-account JSON key, set up by whoever manages GCP.
- variable `GCP_ARTIFACT_REGISTRY_URL` (optional): defaults to `https://asia-southeast1-npm.pkg.dev/uctalent-dev/uc-talents-dev-npm/`.

Never commit an `.npmrc` with credentials (it is git-ignored); the workflow writes it at publish time.

## Consume

Apps already have an `.npmrc` for scope `@uc` (`@uc:registry=<Artifact Registry URL>` + token). Then
`pnpm add @uc/interview-calendar` and import from `@uc/interview-calendar`. Pass the app's own i18n texts via
`labels`. Before the first publish, install locally with `pnpm add file:../uc-component-ui/<tarball from pnpm pack>` or
`link:`, and do not commit that form.
