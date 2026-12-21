FROM docker.io/library/node:26-slim

EXPOSE 8080

ENV NODE_ENV=production

# Corepack is not bundled with Node.js anymore ; it installs the version of pnpm
# that is pinned in the `packageManager` field of package.json
RUN npm install --global corepack@0.37.0 && corepack enable pnpm

WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --prod
COPY . .
RUN node --run build

# Run the scripts with Node.js, so that pnpm is not needed at runtime
ENTRYPOINT ["node", "--run"]
CMD ["start"]
