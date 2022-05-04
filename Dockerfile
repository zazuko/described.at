FROM docker.io/library/node:12-slim

EXPOSE 8080

ENV NODE_ENV=production

WORKDIR /app
COPY package-lock.json package.json ./
RUN npm ci
COPY . .

ENTRYPOINT ["npm", "run"]
CMD ["start"]
