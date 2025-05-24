FROM node:20-slim

WORKDIR /app

COPY backend/package.json ./

RUN apt-get update && \
    apt-get install -y sqlite3 python3 make g++ curl tini && \
    npm install && \
    apt-get clean && \
    rm -rf /var/lib/apt/lists/*

COPY backend/tsconfig.json ./
COPY backend/src ./src
COPY certs ./certs
RUN chmod 644 ./certs/server.key ./certs/server.crt && \
    chown node:node ./certs/server.key ./certs/server.crt


ENV NODE_OPTIONS="--experimental-specifier-resolution=node"

RUN mkdir -p /app/database && \
    npm run build

RUN echo "Checking critical files..." && \
    ls -la dist/interface/controllers/ && \
    ls -la dist/interface/routes/ && \
    ls -la dist/interface/repositories/ && \
    ls -la dist/domain/entities/ && \
    echo "Checking imports in JS files..." && \
    grep -r "import" --include="*.js" dist/ | head -n 20 && \
    echo "Done checking."

EXPOSE 3000

USER node

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "dist/main.js"]
