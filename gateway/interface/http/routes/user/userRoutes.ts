// gateway/interface/http/routes/user/userRoutes.ts

import { FastifyInstance } from "fastify";
import proxy from "@fastify/http-proxy";

const USER_SERVICE_BASE_URL = process.env.USER_SERVICE_BASE_URL || "http://backend:3000";

export async function userRoutes(fastify: FastifyInstance) {
  fastify.register(proxy, {
    upstream: USER_SERVICE_BASE_URL,
    prefix: "/api",
    http2: false,
  });

}