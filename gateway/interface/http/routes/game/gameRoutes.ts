// gateway/interface/http/routes/game/gameRoutes.ts

import { FastifyInstance } from "fastify";
import proxy from "@fastify/http-proxy";

<<<<<<< HEAD
const GAME_SERVICE_BASE_URL = process.env.GAME_SERVICE_BASE_URL || "http://pingpong-service:3000";
=======
const GAME_SERVICE_BASE_URL = process.env.GAME_SERVICE_BASE_URL || "https://pingpong-service:3000";
>>>>>>> 83a8cf8 (feat: game board of players participating in the same game is updated using websocket)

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
