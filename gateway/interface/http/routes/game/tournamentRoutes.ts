// gateway/interface/http/routes/game/tournamentRoutes.ts

import { FastifyInstance } from "fastify";
import proxy from "@fastify/http-proxy";

const GAME_SERVICE_BASE_URL = process.env.GAME_SERVICE_BASE_URL || "https://pingpong-service:3000";

export async function tournamentRoutes(fastify: FastifyInstance) {
  fastify.register(proxy, {
    upstream: GAME_SERVICE_BASE_URL,
    prefix: "/pingpong/api",
    rewritePrefix: "/api",
    websocket: true,
    http2: false,
  });

  // 他にもトーナメント関連の個別routeを追加可能
}