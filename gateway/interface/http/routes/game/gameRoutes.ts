// gateway/interface/http/routes/game/gameRoutes.ts

import { FastifyInstance } from "fastify";
import proxy from "@fastify/http-proxy";

const GAME_SERVICE_BASE_URL = process.env.GAME_SERVICE_BASE_URL || "https://pingpong-service:3000";

export async function gameRoutes(fastify: FastifyInstance) {
  fastify.register(proxy, {
    upstream: GAME_SERVICE_BASE_URL,
    prefix: "/api/games",
    websocket: true,
    http2: false,
    httpMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  });

  // 他にもpingpongゲーム関連の個別routeを追加可能
}
