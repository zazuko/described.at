# described.at

## 0.3.1

### Patch Changes

- 93844aa: License the project under the Apache License 2.0.

## 0.3.0

### Minor Changes

- 5395bda: Publish the Docker image on GitHub Container Registry, as `ghcr.io/zazuko/described.at`, for `linux/amd64` and `linux/arm64`.
- 5395bda: Upgrade Trifid to version 6.
  
  The IRIs of the terms are now dereferenced, such as https://k8s.described.at/Cluster.
  All the vocabularies can be queried with SPARQL on `/-/query`, with YASGUI on `/sparql/`, and explored with Graph Explorer on `/graph-explorer/`.
