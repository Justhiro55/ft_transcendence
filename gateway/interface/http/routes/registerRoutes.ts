// gateway/interface/http/routes/registerRoutes.ts

import { FastifyInstance } from "fastify";
import { userRoutes } from "./user/userRoutes";
import { playerRoutes } from "./game/playerRoutes";
import { gameRoutes } from "./game/gameRoutes";
import { healthRoutes } from "./game/healthRoutes";
import { tournamentRoutes } from "./game/tournamentRoutes";
import { chatRoutes } from "./chat/chatRoutes"

// ユーザー管理サービスのルート登録
export async function registerUserServiceRoutes(fastify: FastifyInstance) {
  await userRoutes(fastify);
  await playerRoutes(fastify);
}

// pingpongゲームサービスのルート登録
export async function registerGameServiceRoutes(fastify: FastifyInstance) {
  await gameRoutes(fastify);
  await healthRoutes(fastify);
  await tournamentRoutes(fastify);
}

// 全サービスのルートをまとめて登録
export async function registerRoutes(fastify: FastifyInstance) {
  // Gateway自身のヘルスチェック
  fastify.get('/health', async (request, reply) => {
    return { status: 'ok', service: 'gateway' };
  });

  await chatRoutes(fastify)
  await registerUserServiceRoutes(fastify);
  await registerGameServiceRoutes(fastify);
}
