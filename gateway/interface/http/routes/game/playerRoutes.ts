// gateway/interface/http/routes/game/playerRoutes.ts

import { FastifyInstance } from "fastify";
import proxy from "@fastify/http-proxy";

const GAME_SERVICE_BASE_URL = process.env.GAME_SERVICE_BASE_URL || "https://user-service:3000";

export async function playerRoutes(fastify: FastifyInstance) {
  fastify.register(proxy, {
    upstream: GAME_SERVICE_BASE_URL,
    prefix: "/api/players",
    http2: false,
  });

  // 他にもプレイヤー関連の個別routeを追加可能
}