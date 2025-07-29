import { FastifyInstance } from "fastify";
import proxy from "@fastify/http-proxy";
import { UserController } from "../../controllers/user/UserController";

const USER_SERVICE_BASE_URL =
  process.env.USER_SERVICE_BASE_URL || "http://user-service:3000";

export async function userRoutes(fastify: FastifyInstance) {

  const userController = new UserController();

  fastify.register(proxy, {
    upstream: USER_SERVICE_BASE_URL,
    prefix: "/auth/api",
    rewritePrefix: "/api",
    http2: false,
  });

  fastify.post("/api/login", userController.login.bind(userController));
}
