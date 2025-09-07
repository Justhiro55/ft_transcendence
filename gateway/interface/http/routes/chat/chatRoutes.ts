import { FastifyInstance } from "fastify";
import proxy from "@fastify/http-proxy";

const LIVECHAT_SERVICE_BASE_URL = process.env.LIVECHAT_SERVICE_BASE_URL || "http://livechat-service:3000";

export async function chatRoutes(fastify: FastifyInstance) {
  fastify.register(proxy, {
    upstream: LIVECHAT_SERVICE_BASE_URL,
    prefix: "/livechat/api",
    rewritePrefix: "/api",
    http2: false,
  });

  // 他にもトーナメント関連の個別routeを追加可能
}