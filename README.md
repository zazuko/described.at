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

This serves https://described.at/. To see another vocabulary, give its base IRI:

```sh
pnpm start-local --dataset-base-url=https://k8s.described.at/
```

## Tests

The tests start an instance, and check that it serves all the vocabularies and their terms:

```sh
pnpm test
```

To test a running instance instead, such as a container, give its URL:

```sh
docker build -t described.at .
docker run --rm -d -p 8080:8080 described.at
TRIFID_URL=http://127.0.0.1:8080 pnpm test
```

## Vocabularies

The vocabularies are the Turtle files of the `vocabs` directory.
`pnpm build` merges them into `dist/vocabs.nq`, which Trifid loads when it starts (`pnpm start-local` and the Docker image do it for you).

To add a vocabulary, add its file to `vocabs`, with its IRI as `@base`, and list it in `vocabs/index.ttl`.

## How to release a new version

Describe your changes in a [changeset](https://github.com/changesets/changesets), and commit it with them:

```sh
pnpm changeset
```

Once it is on the `main` branch, a "Merge to release" pull request is opened, or updated.
Merging it creates the tag of the new version, and the Docker image is then pushed to `ghcr.io/zazuko/described.at`.

## License

Copyright Zazuko GmbH.

Licensed under the [Apache License, Version 2.0](./LICENSE).
