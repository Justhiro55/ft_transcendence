import { FastifyInstance } from "fastify";
import proxy from "@fastify/http-proxy";
import { GameInviteController } from "../../controllers/game/GameInviteController";

const LIVECHAT_SERVICE_BASE_URL =
  process.env.LIVECHAT_SERVICE_BASE_URL || "https://livechat-service:3000";

export async function chatRoutes(fastify: FastifyInstance) {
  const gameInviteController = new GameInviteController();

  fastify.register(proxy, {
    upstream: LIVECHAT_SERVICE_BASE_URL,
    prefix: "/livechat/api",
    rewritePrefix: "/api",
    http2: false,
  });

  fastify.get("/livechat/api/chat/game-invite/:token", async (request, reply) => {
    await gameInviteController.getInviteDetail(request, reply);
  });
}
