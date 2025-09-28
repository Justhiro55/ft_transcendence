import fetch from "node-fetch";
import https from "https";
import fs from "fs";
import { MessageRepository } from "../../application/ports/MessageRepository.js";

// mTLS用の証明書設定
const caCert = fs.readFileSync("/app/certs/ca.crt");
const clientCert = fs.readFileSync("/app/certs/server.crt"); // pingpong-serviceの証明書
const clientKey = fs.readFileSync("/app/certs/server.key");   // pingpong-serviceの秘密鍵

// mTLS対応のHTTPS agent
const mtlsAgent = new https.Agent({
  ca: caCert,                    // 相手のサーバー証明書を検証するためのCA証明書
  cert: clientCert,              // 自分（pingpong-service）の身元を証明するクライアント証明書
  key: clientKey,                // クライアント証明書に対応する秘密鍵
  rejectUnauthorized: true,      // 無効な証明書を拒否
});

const LIVECHAT_SERVICE_BASE_URL =
  process.env.LIVECHAT_SERVICE_BASE_URL || "https://livechat-service:3000";

const secretKey =
  process.env.SERVICE_SECRET_KEY ||
  "development-secret-key-change-in-production";

const serviceId = "pingpong-service";

export interface IsBlockedApiResponseData {
  success: boolean;
  isBlocked: boolean;
  error?: string;
}

export class HttpMessageRepository implements MessageRepository {
  constructor() {}

  async sendNotification(
    recipientIds: number[],
    content: string,
    systemAccountId: number,
    jwt: string
  ): Promise<boolean> {
    try {
      // mTLS認証では、証明書による認証を使用するため、従来のヘッダーベース認証は不要
      const response = await fetch(
        `${LIVECHAT_SERVICE_BASE_URL}/api/chat/notification`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${jwt}`,
            "Content-Type": "application/json",
            // mTLS認証により、x-service-idとx-service-tokenは不要
          },
          agent: mtlsAgent, // mTLS対応のagentを使用
          body: JSON.stringify({
            recipientIds,
            content,
            systemAccountId,
          }),
        }
      );

      if (!response.ok) {
        console.error(
          `Failed to send notification: ${response.status} ${response.statusText}`
        );
        const errorBody = await response.text();
        console.error("Error response:", errorBody);
        return false;
      }

      const data = (await response.json()) as any;
      console.log(
        `Notification sent successfully. Sent: ${
          data.sentCount || 0
        }, Failed: ${data.failedCount || 0}`
      );
      return data.success || false;
    } catch (error) {
      console.error("Failed to send notification:", error);
      return false;
    }
  }
}
