FROM node:20-slim

WORKDIR /app

COPY pingpong-service/package.json ./

RUN apt-get update && \
    apt-get install -y sqlite3 python3 make g++ curl tini && \
    npm install && \
    apt-get clean && \
    rm -rf /var/lib/apt/lists/*

COPY pingpong-service/tsconfig.json ./
COPY pingpong-service/prisma ./prisma
COPY pingpong-service/src ./src
COPY certs ./certs
COPY jwt_certs ./jwt_certs

RUN chmod 644 ./certs/server.key ./certs/server.crt && \
    chown node:node ./certs/server.key ./certs/server.crt

ENV NODE_OPTIONS="--experimental-specifier-resolution=node"

RUN mkdir -p /app/database && \
    npx prisma generate

RUN npm run build

RUN mkdir -p /app/dist/generated && \
    cp -r /app/src/generated/prisma /app/dist/generated/

RUN echo "Checking critical files..." && \
    ls -la dist/interface/controllers/ && \
    ls -la dist/interface/routes/ && \
    ls -la dist/interface/repositories/ && \
    ls -la dist/domain/entities/ && \
    echo "Checking imports in JS files..." && \
    grep -r "import" --include="*.js" dist/ | head -n 20 && \
    echo "Checking Prisma files..." && \
    ls -la dist/generated/prisma/ || echo "Prisma directory not found" && \
    echo "Done checking."

EXPOSE 3000

USER node

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["sh", "-c", "if [ -d prisma/migrations ] && [ \"$(ls -A prisma/migrations 2>/dev/null)\" ]; then npx prisma migrate deploy; else npx prisma db push; fi && node dist/main.js"]
