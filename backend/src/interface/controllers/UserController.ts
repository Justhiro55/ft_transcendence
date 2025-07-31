import { FastifyRequest, FastifyReply } from 'fastify';
import { google } from 'googleapis';
import { UserService } from '../../application/services/UserService.js';
import { PlayerService } from '../../application/services/PlayerService.js';
import { FastifyJwtService } from '../../infrastructure/services/FastifyJwtService.js';
import { OAuth2Client } from 'google-auth-library';
import { User } from '../../domain/entities/User.js';
import { emitWarning } from 'process';


interface RegisterBody {
  email: string;
  password: string;
}

interface LoginBody {
  email: string;
  password: string;
}

interface LoginWithGoogleBody {
  credential: string;
}

interface ConnectAccountBody {
  password: string;
  credential: string;
}

interface UpdateProfileBody {
  email?: string;
  password?: string;
}

interface GoogleCallbackQuery {
  code: string;
}

export class UserController {
  constructor(
    private userService: UserService,
    private playerService: PlayerService,
    private jwtService: FastifyJwtService
  ) { }

  private makeCredentialResponse(user: User) {
    const token = this.jwtService.sign({
      id: user.id,
      email: user.email,
      isTwoFactorEnabled: user.isTwoFactorEnabled
    });

    return {
      token,
      user: {
        id: user.id,
        email: user.email
      }
    };
  }

  async register(request: FastifyRequest<{ Body: RegisterBody }>, reply: FastifyReply) {
    try {
      const { email, password } = request.body;
      const user = await this.userService.createUser(email, password);

      reply.code(201).send({
        message: 'User registered successfully',
        userId: user.id
      });
    } catch (error: any) {
      if (error.message.includes('already exists')) {
        const existUser = await this.userService.getUserByEmail(request.body.email);
        if (existUser.isConnectedWithGoogle && !existUser.isRegisterdPassword) {
          reply.code(409).send({ error: 'already resisterd by Google-Signin' });
        } else {
          reply.code(409).send({ error: 'User already exists' });
        }
      } else {
        reply.code(400).send({ error: error.message });
      }
    }
  }

  async login(request: FastifyRequest<{ Body: LoginBody }>, reply: FastifyReply) {
    try {
      const { email, password } = request.body;
      const user = await this.userService.authenticateUser(email, password);
      if (user.isRegisterdPassword === false) {
        throw new Error("unregistered password");
      }
      reply.send(this.makeCredentialResponse(user));
    } catch (error: any) {
      reply.code(401).send({ error: 'Invalid credentials' });
    }
  }

  private async getGooglePayload(credential: string) {
    const client = new OAuth2Client();
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID
    });
    return ticket.getPayload();
  }

  async loginWithGoogle(request: FastifyRequest<{ Body: LoginWithGoogleBody }>, reply: FastifyReply) {
    try {
      const payload = await this.getGooglePayload(request.body.credential)
      if (!payload?.email) {
        reply.code(400).send({ error: 'incorrect credentials' });
        return;
      }
      const account_email = payload.email;
      let user: User;
      try {
        user = await this.userService.getUserByEmail(account_email);
      } catch (error: any) {
        if (error.message == 'User not found') {
          user = await this.userService.createUser(account_email, 'unset', false, true);
        } else {
          throw error;
        }
      }
      if (user.isRegisterdPassword === true && user.isConnectedWithGoogle === false) {
        reply.code(409).send({ message: 'confilm to conect existing account', 'email': account_email });
        return;
      }
      reply.send(this.makeCredentialResponse(user));
    } catch (error: any) {
      console.log(error);
      reply.code(401).send({ error: 'Invalid credentials' });
    }
  }

  async connectAccountWithGoogle(request: FastifyRequest<{ Body: ConnectAccountBody }>, reply: FastifyReply) {
    try {
      const payload = await this.getGooglePayload(request.body.credential);
      const email = payload?.email
      if (!email) {
        reply.send(400).send({ error: "Invalid credentials"});
        return;
      }
      const user = await this.userService.authenticateUser(email, request.body.password);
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
        isTwoFactorEnabled: user.isTwoFactorEnabled,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      });
    } catch (error: any) {
      reply.code(404).send({ error: 'User not found' });
    }
  }

  async updateProfile(request: FastifyRequest<{ Body: UpdateProfileBody }>, reply: FastifyReply) {
    try {
      const userId = (request as any).user.id;
      const updates = request.body;

      const user = await this.userService.updateUser(userId, updates);

      reply.send({
        id: user.id,
        email: user.email,
        message: 'Profile updated successfully'
      });
    } catch (error: any) {
      reply.code(400).send({ error: error.message });
    }
  }

  async getMyPlayers(request: FastifyRequest, reply: FastifyReply) {
    try {
      const userId = (request as any).user.id;
      const players = await this.playerService.getPlayersByUserId(userId);

      reply.send(players.map(player => ({
        id: player.id,
        alias: player.alias.getValue(),
        userId: player.userId
      })));
    } catch (error: any) {
      reply.code(400).send({ error: error.message });
    }
  }
}
