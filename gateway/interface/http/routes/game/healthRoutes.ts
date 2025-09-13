// gateway/interface/http/routes/game/healthRoutes.ts

import { FastifyInstance } from "fastify";
import proxy from "@fastify/http-proxy";

const GAME_SERVICE_BASE_URL = process.env.GAME_SERVICE_BASE_URL || "https://pingpong-service:3000";

export async function healthRoutes(fastify: FastifyInstance) {
  fastify.register(proxy, {
    upstream: GAME_SERVICE_BASE_URL,
    prefix: "/api/health",
    http2: false,
  });

  // 他にもヘルスチェック関連の個別routeを追加可能
}
