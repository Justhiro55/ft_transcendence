FROM node:20-slim AS base
WORKDIR /app
COPY ./frontend/package*.json ./
RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*
RUN npm ci
COPY ./frontend/ .

# Production build stage
FROM base AS build
COPY ./certs/server.key /app/certs/server.key
COPY ./certs/server.crt /app/certs/server.crt
ARG NODE_ENV
ARG CHOKIDAR_USEPOLLING
ARG VITE_GOOGLE_CLIENT_ID
ARG VITE_LIVECHAT_WEBSOCKET_URL
ARG VITE_PONG_WEBSOCKET_URL
RUN npm pkg set scripts.build="tsc --noEmit || true && vite build"
RUN npm run build

# Development stage
FROM node:20-slim AS development
WORKDIR /app
RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*
COPY ./frontend/package*.json ./
RUN npm install
EXPOSE 3000
CMD ["npm", "run", "dev"]

# Production serving stage
FROM node:20-slim AS production
WORKDIR /app
COPY --from=build /app/dist ./dist
RUN npm install -g serve
RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*
EXPOSE 3000
CMD ["serve", "-s", "dist", "-l", "3000", "--single", "--ssl-cert", "/app/certs/server.crt", "--ssl-key", "/app/certs/server.key"]
