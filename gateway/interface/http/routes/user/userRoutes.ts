import { FastifyInstance } from "fastify";
import proxy from "@fastify/http-proxy";

const USER_SERVICE_BASE_URL =
  process.env.USER_SERVICE_BASE_URL || "https://user-service:3000";

export async function userRoutes(fastify: FastifyInstance) {
  fastify.register(proxy, {
    upstream: USER_SERVICE_BASE_URL,
    prefix: "/auth/api",
    rewritePrefix: "/api",
    http2: false,
    httpMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  });
}
