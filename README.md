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

1. `pnpm changeset` (pick the package and bump), commit the generated file in the PR.
2. After merge, `pnpm version-packages`, commit, tag `vX.Y.Z` and push the tag. `.github/workflows/publish.yml`
   builds, tests and runs `changeset publish` (manual run with `dry_run=true` only builds and tests).
3. Apps then bump `@uc/interview-calendar` in their `package.json`.

Secrets and variables the GitHub repo needs (same names as `uc-identity`):

- secret `GCP_ARTIFACT_REGISTRY_TOKEN`: service-account token with writer access to the Artifact Registry repo.
- variable `GCP_ARTIFACT_REGISTRY_URL` (optional): defaults to `https://asia-southeast1-npm.pkg.dev/uctalent-dev/uc-talents-dev-npm/`.

Never commit an `.npmrc` with credentials (it is git-ignored); the workflow writes it at publish time.

## Consume

Apps already have an `.npmrc` for scope `@uc` (`@uc:registry=<Artifact Registry URL>` + token). Then
`pnpm add @uc/interview-calendar` and import from `@uc/interview-calendar`. Pass the app's own i18n texts via
`labels`. Before the first publish, install locally with `pnpm add file:../uc-component-ui/<tarball from pnpm pack>` or
`link:`, and do not commit that form.
