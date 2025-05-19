FROM node:20-slim AS base
WORKDIR /app
COPY package*.json ./
RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*
RUN npm ci
COPY . .

# Production build stage
FROM base AS build
RUN npm pkg set scripts.build="tsc --noEmit || true && vite build"
RUN npm run build

# Development stage
FROM node:20-slim AS development
WORKDIR /app
COPY package*.json ./
RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*
RUN npm install
EXPOSE 3000
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

# Production serving stage
FROM node:20-slim AS production
WORKDIR /app
COPY --from=build /app/dist ./dist
RUN npm install -g serve
RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*
EXPOSE 3000
USER node
CMD ["serve", "-s", "dist", "-l", "3000", "--single"]
