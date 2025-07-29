// JWT生成・検証ロジック例（jsonwebtoken使用）

import jwt from "jsonwebtoken";
import { FastifyRequest, FastifyReply } from "fastify";

import fs from "fs";
const JWT_PUBLIC_KEY: string = (() => {
  try {
    return fs.readFileSync(process.env.JWT_PUBLIC_KEY_PATH ?? "/app/jwt_certs/public.pem", "utf8");
  } catch (e) {
    throw new Error("JWT公開鍵の読み込みに失敗しました: " + e);
  }
})();

export function verifyToken(token: string): object | null {
  try {
    const verified = jwt.verify(token, JWT_PUBLIC_KEY, { algorithms: ["RS256"] });
    if (typeof verified === "string") return null;
    return verified;
  } catch (err) {
    return null;
  }
}

/**
 * Fastify用認証ミドルウェア
 */
export async function authenticate(request: FastifyRequest, reply: FastifyReply) {
  const authHeader = request.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    reply.code(401).send({ message: "Missing or invalid Authorization header" });
    return;
  }
  const token = authHeader.slice(7);
  const payload = verifyToken(token);
  if (!payload) {
    reply.code(401).send({ message: "Invalid or expired token" });
    return;
  }
  // 必要ならrequest.user = payload などでセット
}
