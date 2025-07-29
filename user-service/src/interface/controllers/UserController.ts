import { FastifyRequest, FastifyReply } from 'fastify';
import { UserService } from '../../application/services/UserService.js';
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
      reply.code(401).send({ error: error.message || String(error) });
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
    } catch (error: any) {
      reply.code(400).send({ error: error.message });
    }
  }
}
