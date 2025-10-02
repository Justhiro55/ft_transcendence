import fetch from "node-fetch";
import fs from "fs";
import https from "https";

export interface JwtTokenData {
  token: string;
  expiresAt: Date;
  userId: number;
}

export class SystemJwtManager {
  private cachedToken: JwtTokenData | null = null;
  private refreshTimer: NodeJS.Timeout | null = null;
  private readonly userServiceUrl: string;
  private readonly systemEmail: string;
  private readonly systemPassword: string;
  private readonly httpsAgent: https.Agent;

  constructor() {
    this.userServiceUrl =
      process.env.USER_SERVICE_BASE_URL || "https://user-service:3000";
    this.systemEmail =
      process.env.SYSTEM_ACCOUNT_EMAIL || "system@pingpong.internal";

    const password = process.env.SYSTEM_ACCOUNT_PASSWORD;
    if (!password) {
      throw new Error(
        "SYSTEM_ACCOUNT_PASSWORD environment variable is required"
      );
    }
    this.systemPassword = password;

    // Create HTTPS agent that accepts self-signed certificates for internal communication
    this.httpsAgent = new https.Agent({
      ca: fs.readFileSync("/app/certs/ca.crt"),
      rejectUnauthorized: false,
    });
  }

  /**
   * Get a valid JWT token, refreshing if necessary
   */
  async getValidToken(): Promise<string> {
    // Check if we have a cached token that's still valid
    if (this.cachedToken && this.isTokenValid(this.cachedToken)) {
      return this.cachedToken.token;
    }

    // Token is expired or doesn't exist, get a new one
    await this.refreshTokenWithRetry();

    if (!this.cachedToken) {
      throw new Error("Failed to obtain system JWT token");
    }

    return this.cachedToken.token;
  }

  /**
   * Refresh token with retry logic for startup scenarios
   */
  private async refreshTokenWithRetry(
    maxRetries: number = 3,
    delayMs: number = 5000
  ): Promise<void> {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        await this.refreshToken();
        return; // Success, exit retry loop
      } catch (error) {
        console.warn(
          `System JWT token refresh attempt ${attempt}/${maxRetries} failed:`,
          error
        );

        if (attempt === maxRetries) {
          throw error; // Final attempt failed, throw error
        }

        // Wait before retry (exponential backoff)
        const delay = delayMs * Math.pow(2, attempt - 1);
        console.log(`Retrying in ${delay}ms...`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  /**
   * Force refresh the JWT token
   */
  async refreshToken(): Promise<void> {
    try {
      const response = await fetch(`${this.userServiceUrl}/api/users/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: this.systemEmail,
          password: this.systemPassword,
        }),
        agent: this.httpsAgent,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Login failed: ${response.status} - ${errorText}`);
      }

      const data = (await response.json()) as any;
      console.log(`[DEBUG] Login response data:`, data);

      // user-serviceは token フィールドを返すので、それに合わせる
      if (!data.token) {
        throw new Error("No token in login response");
      }

      // Calculate expiration time (assuming 1 hour token lifetime)
      const expiresAt = new Date(Date.now() + 55 * 60 * 1000); // 55 minutes to allow for refresh margin

      this.cachedToken = {
        token: data.token,
        expiresAt,
        userId: data.user?.id || 0,
      };

      // Schedule automatic refresh before expiration
      this.scheduleTokenRefresh();

      console.log("System JWT token refreshed successfully");
    } catch (error) {
      console.error("Failed to refresh system JWT token:", error);
      this.cachedToken = null;
      throw error;
    }
  }

  /**
   * Check if a token is still valid (not expired)
   */
  private isTokenValid(tokenData: JwtTokenData): boolean {
    const now = new Date();
    const bufferTime = 5 * 60 * 1000; // 5 minutes buffer
    return tokenData.expiresAt.getTime() > now.getTime() + bufferTime;
  }

  /**
   * Schedule automatic token refresh
   */
  private scheduleTokenRefresh(): void {
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
    }

    if (!this.cachedToken) {
      return;
    }

    const now = new Date();
    const refreshTime =
      this.cachedToken.expiresAt.getTime() - now.getTime() - 10 * 60 * 1000; // 10 minutes before expiration

    if (refreshTime > 0) {
      this.refreshTimer = setTimeout(async () => {
        try {
          await this.refreshToken();
        } catch (error) {
          console.error("Automatic token refresh failed:", error);
        }
      }, refreshTime);
    }
  }

  /**
   * Get current token info (for debugging)
   */
  getTokenInfo(): { hasToken: boolean; expiresAt?: Date; userId?: number } {
    if (!this.cachedToken) {
      return { hasToken: false };
    }

    return {
      hasToken: true,
      expiresAt: this.cachedToken.expiresAt,
      userId: this.cachedToken.userId,
    };
  }

  /**
   * Initialize the JWT manager by getting the first token
   */
  async initialize(): Promise<void> {
    try {
      await this.refreshToken();
      console.log("SystemJwtManager initialized successfully");
    } catch (error) {
      console.error("Failed to initialize SystemJwtManager:", error);
      throw error;
    }
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
    this.cachedToken = null;
  }
}

// Singleton instance
let systemJwtManagerInstance: SystemJwtManager | null = null;

export function getSystemJwtManager(): SystemJwtManager {
  if (!systemJwtManagerInstance) {
    systemJwtManagerInstance = new SystemJwtManager();
  }
  return systemJwtManagerInstance;
}
