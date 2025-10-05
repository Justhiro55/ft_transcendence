import fetch from "node-fetch";
import fs from "fs";
import https from "https";
import { getSystemJwtManager } from "../services/SystemJwtManager.js";

const caCert = fs.readFileSync("/app/certs/ca.crt");
const Agent = new https.Agent({
  ca: caCert,
  rejectUnauthorized: true,
});

const LIVECHAT_SERVICE_BASE_URL =
  process.env.LIVECHAT_SERVICE_BASE_URL || "https://livechat-service:3000";

export interface NotificationData {
  recipientIds: number[];
  content: string;
}

export interface NotificationResult {
  success: boolean;
  message?: string;
  error?: string;
  successCount?: number;
  failedCount?: number;
}

export class HttpMessageRepository {
  constructor() {}

  async sendTournamentNotification(
    notificationData: NotificationData
  ): Promise<NotificationResult> {
    try {
      // Get valid JWT token from SystemJwtManager
      const jwtManager = getSystemJwtManager();
      const token = await jwtManager.getValidToken();

      const response = await fetch(
        `${LIVECHAT_SERVICE_BASE_URL}/api/chat/notification`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(notificationData),
          agent: Agent,
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Notification failed: ${response.status} - ${errorText}`
        );
      }

      const result = (await response.json()) as NotificationResult;
      console.log("Tournament notification sent successfully:", result);

      return result;
    } catch (error) {
      console.error("Failed to send tournament notification:", error);
      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Unknown error occurred",
      };
    }
  }
}

// Singleton instance
let httpMessageRepositoryInstance: HttpMessageRepository | null = null;

export function getHttpMessageRepository(): HttpMessageRepository {
  if (!httpMessageRepositoryInstance) {
    httpMessageRepositoryInstance = new HttpMessageRepository();
  }
  return httpMessageRepositoryInstance;
}
