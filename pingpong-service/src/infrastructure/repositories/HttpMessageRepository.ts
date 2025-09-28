import fetch from "node-fetch";
import https from "https";
import fs from "fs";
import { MessageRepository } from "../../application/ports/MessageRepository.js";

// CA証明書を使用した安全なHTTPS agent
const caCert = fs.readFileSync("/app/certs/ca.crt");
const httpsAgent = new https.Agent({
  ca: caCert,
  rejectUnauthorized: true,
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
      const serviceToken = Buffer.from(`${serviceId}:${secretKey}`).toString(
        "base64"
      );

      const response = await fetch(
        `${LIVECHAT_SERVICE_BASE_URL}/api/chat/notification`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${jwt}`,
            "Content-Type": "application/json",
            "x-service-id": serviceId,
            "x-service-token": serviceToken,
          },
          agent: httpsAgent,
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
