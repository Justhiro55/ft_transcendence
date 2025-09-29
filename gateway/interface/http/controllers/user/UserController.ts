// gateway/interface/http/controllers/user/UserController.ts

import { FastifyRequest, FastifyReply } from "fastify";

const USER_SERVICE_BASE_URL =
  process.env.USER_SERVICE_BASE_URL || "https://user-service:3000";

export class UserController {
  async login(request: FastifyRequest, reply: FastifyReply) {
    const headers: Record<string, string> = {
      "content-type": "application/json",
    };
    const res = await fetch(`${USER_SERVICE_BASE_URL}/api/login`, {
      method: "POST",
      headers,
      body: JSON.stringify(request.body),
    });
    const data = await res.json();
    reply.code(res.status).send(data);
  }
}