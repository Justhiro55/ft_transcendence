FROM node:20-slim

WORKDIR /app

COPY package*.json ./

RUN apt-get update && \
    apt-get install -y sqlite3 python3 make g++ curl tini && \
    npm install && \
    apt-get clean && \
    rm -rf /var/lib/apt/lists/*

COPY tsconfig.json ./
COPY src ./src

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

ENV NODE_ENV=production
ENV DATABASE_PATH=/app/database/db.sqlite

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "dist/main.js"]
