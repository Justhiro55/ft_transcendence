import { FastifyRequest, FastifyReply } from "fastify";
import { google } from "googleapis";
import { UserService } from "../../application/services/UserService.js";
import { FastifyJwtService } from "../../infrastructure/services/FastifyJwtService.js";
import { OAuth2Client } from "google-auth-library";
import { User } from "../../domain/entities/User.js";
import { emitWarning } from "process";

interface RegisterBody {
  email: string;
  password: string;
}

interface LoginBody {
  email: string;
  password: string;
}

interface auth2FABody {
  email?: string;
  credential?: string;
  sessionJwt: string;
  TOTPCode: number;
}

interface LoginWithGoogleBody {
  credential: string;
}

interface ConnectAccountBody {
  password: string;
  credential: string;
}

interface UpdateProfileBody {
  id: number | undefined;
  email?: string;
  password?: string;
  displayName?: string;
  avatar?: string;
  secret?: string;
  isTwoFactorEnabled?: boolean;
  message: string;
}

interface GoogleCallbackQuery {
  code: string;
}

export class UserController {
  constructor(
    private userService: UserService,
    private jwtService: FastifyJwtService
  ) {}

  private twoFASessionExpire = '5m';

  private makeCredentialResponse(user: User) {
    const token = this.jwtService.sign({
      id: user.id,
      email: user.email,
      isTwoFactorEnabled: user.isTwoFactorEnabled,
    });

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
      },
    };
  }

  async register(
    request: FastifyRequest<{ Body: RegisterBody }>,
    reply: FastifyReply
  ) {
    try {
      const { email, password } = request.body;
      const user = await this.userService.createUser(email, password);

      reply.code(201).send({
        message: "User registered successfully",
        userId: user.id,
      });
    } catch (error: any) {
      if (error.message.includes("already exists")) {
        const existUser = await this.userService.getUserByEmail(
          request.body.email
        );
        if (existUser.isConnectedWithGoogle && !existUser.isRegisteredPassword) {
          reply.code(409).send({ error: "already resisterd by Google-Signin" });
        } else {
          reply.code(409).send({ error: "User already exists" });
        }
      } else {
        reply.code(400).send({ error: error.message });
      }
    }
  }

  async login(
    request: FastifyRequest<{ Body: LoginBody }>,
    reply: FastifyReply
  ) {
    try {
      const { email, password } = request.body;
      let user = await this.userService.authenticateUser(email, password);
      if (user.isTwoFactorEnabled) {
        user = await this.userService.makeSession(user);
        const sessionJwt = this.jwtService.signEphemeralSessions({
          email: user.email,
          sessionId: user.sessionId,
          request: 'login'
        }, this.twoFASessionExpire);
        reply.code(401).send({ message: '2FA authentication required', sessionJwt: sessionJwt });
        return;
      }
      if (user.isRegisteredPassword === false) {
        throw new Error("unregistered password");
      }
      reply.send(this.makeCredentialResponse(user));
    } catch (error: any) {
      reply.code(403).send({ error: 'Invalid credentials' });
    }
  }

  async auth2FA(request: FastifyRequest<{ Body: auth2FABody }>, reply: FastifyReply) {
    try {
      const { email, credential, sessionJwt, TOTPCode, } = request.body;
      let payload;
      let sessionId;
      try {
        payload = this.jwtService.verifyEphemeralSessions(sessionJwt) as any;
        sessionId = payload.sessionId;
      } catch (error: any) {
        throw { status: 403, message: "session expired" };
      }
      let userEmail: string;
      if (typeof email === 'string') {
        userEmail = email;
      } else if (typeof credential === 'string') {
        const payload = await this.getGooglePayload(credential);
        if (!payload?.email) {
          throw { status: 400, message: "email is unknown" };
        }
        userEmail = payload.email;
      } else {
        throw { status: 400, message: "email is unknown" };
      }
      const user = await this.userService.auth2FA(userEmail, sessionId, TOTPCode);
      this.userService.disableSession(user);
      if (payload.request === 'connect') {
        await this.userService.connectAccountWithGoogle(payload.email);
      }
      reply.send(this.makeCredentialResponse(user));
    } catch (error: any) {
      console.log(error);
      reply.code(error.status).send({ error: error.message });
    }
  }

  private async getGooglePayload(credential: string) {
    const client = new OAuth2Client();
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    return ticket.getPayload();
  }

  async loginWithGoogle(
    request: FastifyRequest<{ Body: LoginWithGoogleBody }>,
    reply: FastifyReply
  ) {
    try {
      const payload = await this.getGooglePayload(request.body.credential);
      if (!payload?.email) {
        reply.code(400).send({ error: "incorrect credentials" });
        return;
      }
      const account_email = payload.email;
      let user: User;
      try {
        user = await this.userService.getUserByEmail(account_email);
      } catch (error: any) {
        if (error.message == "User not found") {
          user = await this.userService.createUser(
            account_email,
            "unset",
            false,
            true
          );
        } else {
          throw error;
        }
      }
      if (
        user.isRegisteredPassword === true &&
        user.isConnectedWithGoogle === false
      ) {
        reply
          .code(409)
          .send({
            message: "confilm to conect existing account",
            email: account_email,
          });
        return;
      }
      if (user.isTwoFactorEnabled) {
        user = await this.userService.makeSession(user);
        const sessionJwt = this.jwtService.signEphemeralSessions({
          email: user.email,
          sessionId: user.sessionId,
          request: 'login'
        }, this.twoFASessionExpire);
        reply.code(401).send({ message: '2FA authentication required', sessionJwt: sessionJwt });
        return;
      }
      reply.send(this.makeCredentialResponse(user));
    } catch (error: any) {
      console.log(error);
      reply.code(403).send({ error: 'Invalid credentials' });
    }
  }

  async connectAccountWithGoogle(
    request: FastifyRequest<{ Body: ConnectAccountBody }>,
    reply: FastifyReply
  ) {
    try {
      const payload = await this.getGooglePayload(request.body.credential);
      const email = payload?.email;
      if (!email) {
        reply.code(400).send({ error: "Invalid credentials" });
        return;
      }
      let user = await this.userService.authenticateUser(
        email,
        request.body.password
      );
      if (user.isTwoFactorEnabled) {
        user = await this.userService.makeSession(user);
        const sessionJwt = this.jwtService.signEphemeralSessions({
          email: user.email,
          sessionId: user.sessionId,
          request: 'connect'
        }, this.twoFASessionExpire);
        reply.code(401).send({ message: '2FA authentication required', sessionJwt: sessionJwt });
        return
      }
      await this.userService.connectAccountWithGoogle(email);

      reply.send(this.makeCredentialResponse(user));
    } catch (error: any) {
      reply.code(400).send({ error: error.message });
    }
  }

  async getProfile(request: FastifyRequest, reply: FastifyReply) {
    try {
      const userId = (request as any).user.id;
      const user = await this.userService.getUserById(userId);

      reply.send({
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        avatar: user.avatar,
        isTwoFactorEnabled: user.isTwoFactorEnabled,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      });
    } catch (error: any) {
      reply.code(404).send({ error: "User not found" });
    }
  }

  async updateProfile(
    request: FastifyRequest<{ Body: UpdateProfileBody }>,
    reply: FastifyReply
  ) {
    try {
      const userId = (request as any).user.id;
      const updates = request.body;

      const beforeUpdateUser = await this.userService.getUserById(userId);
      const user = await this.userService.updateUser(userId, updates);

      let response: UpdateProfileBody = {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        avatar: user.avatar,
        message: "Profile updated successfully",
      }

      if (beforeUpdateUser.isTwoFactorEnabled === false && user.isTwoFactorEnabled === true) {
        response.secret = this.userService.encodeBase32(user.twoFactorSecret as Uint8Array);
      }
      reply.send(response);
    } catch (error: any) {
      reply.code(400).send({ error: error.message });
    }
  }

  async getMyPlayers(request: FastifyRequest, reply: FastifyReply) {
    try {
      const userId = (request as any).user.id;
      // TODO: Implement player service integration
      reply.send({ message: "getMyPlayers not yet implemented", userId });
    } catch (error: any) {
      reply.code(400).send({ error: error.message });
    }
  }

  async getUserProfile(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { userId } = request.params as any;
      const currentUserId = (request as any).user?.id;

      if (!currentUserId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const user = await this.userService.getUserById(parseInt(userId));

      reply.send({
        id: user.id,
        email: user.email,
        displayName: (user as any).displayName,
        avatar: (user as any).avatar,
        isOnline: (user as any).isOnline,
        lastSeen: (user as any).lastSeen,
        createdAt: user.createdAt,
      });
    } catch (error: any) {
      reply.code(404).send({ error: "User not found" });
    }
  }

  async getUserProfileByDisplayName(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { displayName } = request.params as any;
      const currentUserId = (request as any).user?.id;

      if (!currentUserId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const user = await this.userService.getUserByDisplayName(displayName);

      reply.send({
        id: user.id,
        email: user.email,
        displayName: (user as any).displayName,
        avatar: (user as any).avatar,
        isOnline: (user as any).isOnline,
        lastSeen: (user as any).lastSeen,
        createdAt: user.createdAt,
      });
    } catch (error: any) {
      reply.code(404).send({ error: "User not found" });
    }
  }

  async updateUserProfile(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { displayName, avatar } = request.body as any;
      const userId = (request as any).user?.id;

      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const user = await this.userService.getUserById(userId);

      if (displayName !== undefined) {
        (user as any).displayName = displayName;
      }

      if (avatar !== undefined) {
        (user as any).avatar = avatar;
      }

      await this.userService.updateUser(userId, {
        displayName: (user as any).displayName,
        avatar: (user as any).avatar,
      });

      reply.send({
        id: user.id,
        email: user.email,
        displayName: (user as any).displayName,
        avatar: (user as any).avatar,
        message: "Profile updated successfully",
      });
    } catch (error: any) {
      reply.code(400).send({ error: error.message });
    }
  }

  async searchUsers(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { q } = request.query as any;
      const currentUserId = (request as any).user?.id;

      if (!currentUserId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const users = await this.userService.searchUsers(q, currentUserId);

      reply.send(
        users.map((user) => ({
          id: user.id,
          email: user.email,
          displayName: (user as any).displayName || user.email.split("@")[0],
          avatar: (user as any).avatar,
          isOnline: (user as any).isOnline || false,
        }))
      );
    } catch (error: any) {
      reply.code(400).send({ error: error.message });
    }
  }

  async getAllUsers(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { limit = 50, offset = 0 } = request.query as any;
      const currentUserId = (request as any).user?.id;

      if (!currentUserId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const users = await this.userService.getAllUsers(
        limit,
        offset,
        currentUserId
      );

      reply.send(
        users.map((user) => ({
          id: user.id,
          email: user.email,
          displayName: (user as any).displayName || user.email.split("@")[0],
          avatar: (user as any).avatar,
          isOnline: (user as any).isOnline || false,
        }))
      );
    } catch (error: any) {
      reply.code(400).send({ error: error.message });
    }
  }

  async updateOnlineStatus(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { isOnline } = request.body as any;
      const userId = (request as any).user?.id;

      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      await this.userService.updateOnlineStatus(userId, isOnline);

      reply.send({
        message: "Online status updated successfully",
        isOnline,
      });
    } catch (error: any) {
      reply.code(400).send({ error: error.message });
    }
  }

  async getOnlineUsers(request: FastifyRequest, reply: FastifyReply) {
    try {
      const currentUserId = (request as any).user?.id;

      if (!currentUserId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const users = await this.userService.getOnlineUsers(currentUserId);

      reply.send(
        users.map((user) => ({
          id: user.id,
          email: user.email,
          displayName: (user as any).displayName || user.email.split("@")[0],
          avatar: (user as any).avatar,
          isOnline: (user as any).isOnline,
          lastSeen: (user as any).lastSeen,
        }))
      );
    } catch (error: any) {
      reply.code(400).send({ error: error.message });
    }
  }

  async heartbeat(request: FastifyRequest, reply: FastifyReply) {
    try {
      const userId = (request as any).user?.id;

      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      // 専用のハートビートメソッドを使用してアクティブ状態を維持
      await this.userService.heartbeat(userId);

      reply.send({
        message: "Heartbeat received",
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      reply.code(400).send({ error: error.message });
    }
  }
}
