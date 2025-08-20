import { FastifyInstance } from 'fastify';
import { JwtService } from '../../application/ports/JwtService.js';

export class FastifyJwtService implements JwtService {
  constructor(private readonly fastify: FastifyInstance) {}

  sign(payload: object, expires: string = '24h'): string {
    return this.fastify.jwt.sign(payload, { expiresIn: expires });
  }

  verify(token: string): object {
    return this.fastify.jwt.verify(token);
  }
}
