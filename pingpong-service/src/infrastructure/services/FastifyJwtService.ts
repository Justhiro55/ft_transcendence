import { FastifyInstance } from 'fastify';
import { JwtService } from '../../application/ports/JwtService.js';

export class FastifyJwtService implements JwtService {
  constructor(private readonly fastify: FastifyInstance) {}

  sign(payload: object): string {
    return this.fastify.jwt.sign(payload, { expiresIn: '24h' });
  }

  verify(token: string): object {
    return this.fastify.jwt.verify(token);
  }
}
