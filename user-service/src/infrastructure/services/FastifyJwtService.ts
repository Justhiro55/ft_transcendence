import { FastifyInstance } from 'fastify';
import { JwtService } from '../../application/ports/JwtService.js';
import { readFileSync } from 'fs';

export class FastifyJwtService implements JwtService {
  ephemeralSessionsSecret: {
    private: NonSharedBuffer,
    public: NonSharedBuffer,
  }

  constructor(private readonly fastify: FastifyInstance) {
    this.ephemeralSessionsSecret = {
      private: readFileSync(process.env.JWT_EPHEMERAL_SESSION_PRIVATE_KEY_PATH ?? '/app/certs/jwt_ephemeral_session_private.pem'),
      public: readFileSync(process.env.JWT_EPHEMERAL_SESSION_PUBLIC_KEY_PATH ?? '/app/certs/jwt_ephemeral_session_public.pem')
    }
  }  

  sign(payload: object, expires: string = '24h'): string {
    return this.fastify.jwt.sign(payload, { expiresIn: expires });
  }

  verify(token: string): object {
    return this.fastify.jwt.verify(token);
  }

  signEphemeralSessions(payload: object, expires: string = '24h'): string {
    return this.fastify.jwt.sign(payload, {
      expiresIn: expires,
      key: this.ephemeralSessionsSecret.private,
      algorithm: 'RS256'
    });
  }

  verifyEphemeralSessions(token: string): object {
    return this.fastify.jwt.verify(token, {
      key: this.ephemeralSessionsSecret.public,
      algorithms: ['RS256']
    });
  }
}
