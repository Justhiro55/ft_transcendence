import { FastifyRequest, FastifyReply } from 'fastify';
import { google } from 'googleapis';
import { UserService } from '../../application/services/UserService.js';
import { PlayerService } from '../../application/services/PlayerService.js';
import { FastifyJwtService } from '../../infrastructure/services/FastifyJwtService.js';
import { OAuth2Client } from 'google-auth-library';
import { User } from '../../domain/entities/User.js';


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

interface UpdateProfileBody {
  email?: string;
  password?: string;
}

interface GoogleCallbackQuery {
  code: string;
}

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_CALLBACK
);

export class UserController {
  constructor(
    private userService: UserService,
    private playerService: PlayerService,
    private jwtService: FastifyJwtService
  ) { }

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
        reply.code(409).send({ error: 'User already exists' });
      } else {
        reply.code(400).send({ error: error.message });
      }
    }
  }

  async login(request: FastifyRequest<{ Body: LoginBody }>, reply: FastifyReply) {
    try {
      const { email, password } = request.body;
      const user = await this.userService.authenticateUser(email, password);

      const token = this.jwtService.sign({
        id: user.id,
        email: user.email,
        isTwoFactorEnabled: user.isTwoFactorEnabled
      });

      reply.send({
        token,
        user: {
          id: user.id,
          email: user.email
        }
      });
    } catch (error: any) {
      reply.code(401).send({ error: 'Invalid credentials' });
    }
  }

  async loginWithGoogle(request: FastifyRequest<{ Body: LoginWithGoogleBody }>, reply: FastifyReply) {
    try {
      const client = new OAuth2Client();
      const ticket = await client.verifyIdToken({
        idToken: request.body.credential,
        audience: process.env.GOOGLE_CLIENT_ID
      });
      const payload = ticket.getPayload();
      if (!payload?.email) {
        reply.code(400).send({ error: 'incorrect credentials' });
        return;
      }
      const account_email = payload.email + '@GoogleAccount';
      console.log(account_email);
      let user: User;
      if (await this.userService.isExistByEmail(account_email) === false) {
        user = await this.userService.createUser(account_email, 'unset');
      } else {
        user = await this.userService.authenticateUser(account_email, 'unset');
      }
      const token = this.jwtService.sign({
        id: user.id,
        email: user.email,
        isTwoFactorEnabled: user.isTwoFactorEnabled
      });

      reply.send({
        token,
        user: {
          id: user.id,
          email: user.email
        }
      })
    } catch (error: any) {
      console.log(error);
      reply.code(401).send({ error: 'Invalid credentials' });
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
