import { FastifyRequest, FastifyReply } from 'fastify';
import { UserService } from '../../application/services/UserService.js';
import { PlayerService } from '../../application/services/PlayerService.js';
import { FastifyJwtService } from '../../infrastructure/services/FastifyJwtService.js';

interface RegisterBody {
  email: string;
  password: string;
}

interface LoginBody {
  email: string;
  password: string;
}

interface UpdateProfileBody {
  email?: string;
  password?: string;
}

export class UserController {
  constructor(
    private userService: UserService,
    private playerService: PlayerService,
    private jwtService: FastifyJwtService
  ) {}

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

  async getUserProfile(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { userId } = request.params as any;
      const currentUserId = (request as any).user?.id;

      if (!currentUserId) {
        return reply.code(401).send({ error: 'Unauthorized' });
      }

      const user = await this.userService.getUserById(parseInt(userId));

      reply.send({
        id: user.id,
        email: user.email,
        displayName: (user as any).displayName,
        avatar: (user as any).avatar,
        isOnline: (user as any).isOnline,
        lastSeen: (user as any).lastSeen,
        createdAt: user.createdAt
      });
    } catch (error: any) {
      reply.code(404).send({ error: 'User not found' });
    }
  }

  async updateUserProfile(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { displayName, avatar } = request.body as any;
      const userId = (request as any).user?.id;

      if (!userId) {
        return reply.code(401).send({ error: 'Unauthorized' });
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
        avatar: (user as any).avatar
      });

      reply.send({
        id: user.id,
        email: user.email,
        displayName: (user as any).displayName,
        avatar: (user as any).avatar,
        message: 'Profile updated successfully'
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
        return reply.code(401).send({ error: 'Unauthorized' });
      }

      const users = await this.userService.searchUsers(q, currentUserId);

      reply.send(users.map(user => ({
        id: user.id,
        email: user.email,
        displayName: (user as any).displayName || user.email.split('@')[0],
        avatar: (user as any).avatar,
        isOnline: (user as any).isOnline || false
      })));
    } catch (error: any) {
      reply.code(400).send({ error: error.message });
    }
  }

  async getAllUsers(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { limit = 50, offset = 0 } = request.query as any;
      const currentUserId = (request as any).user?.id;

      if (!currentUserId) {
        return reply.code(401).send({ error: 'Unauthorized' });
      }

      const users = await this.userService.getAllUsers(limit, offset, currentUserId);

      reply.send(users.map(user => ({
        id: user.id,
        email: user.email,
        displayName: (user as any).displayName || user.email.split('@')[0],
        avatar: (user as any).avatar,
        isOnline: (user as any).isOnline || false
      })));
    } catch (error: any) {
      reply.code(400).send({ error: error.message });
    }
  }
}
