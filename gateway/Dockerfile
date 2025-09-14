FROM node:20-slim

RUN apt-get update && \
apt-get install -y python3 make g++ curl tini && \
apt-get clean && \
rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY gateway/package.json ./
COPY gateway/package-lock.json ./
RUN npm install

RUN pwd && ls
COPY certs/ ./certs
RUN chmod 644 ./certs/ca.key ./certs/ca.crt && \
    chown node:node ./certs/ca.key ./certs/ca.crt

COPY ./gateway .

ENV NODE_OPTIONS="--experimental-specifier-resolution=node"

EXPOSE 8080

USER node

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["npx", "ts-node", "main.ts"]