# Described.at

Trifid instance for: https://described.at/

## Local development

[Corepack](https://github.com/nodejs/corepack) provides the version of pnpm that is pinned in `package.json`:

```sh
npm install --global corepack # not bundled with Node.js 25 and later
corepack enable pnpm

pnpm install
pnpm start-local # http://localhost:8282/
```

## How to deploy a new version

```sh
# do your changes, commit and push them
pnpm version patch # or 'minor' or 'major'
git push && git push --tags
```
