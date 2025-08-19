FROM node:20-slim

WORKDIR /app

COPY package.json ./
COPY package-lock.json ./

RUN apt-get update && \
    apt-get install -y python3 make g++ curl tini && \
    npm install && \
    apt-get clean && \
    rm -rf /var/lib/apt/lists/*

COPY . .

ENV NODE_OPTIONS="--experimental-specifier-resolution=node"

RUN npm run build || true

EXPOSE 8080

USER node

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["npx", "ts-node", "main.ts"]