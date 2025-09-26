import { FastifyRequest, FastifyReply } from 'fastify';

export interface ServiceAuthOptions {
  allowedServices: string[];
  secretKey: string;
}

export class ServiceAuth {
  private allowedServices: Set<string>;
  private secretKey: string;

  constructor(options: ServiceAuthOptions) {
    this.allowedServices = new Set(options.allowedServices);
    this.secretKey = options.secretKey;
  }

  async authenticate(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const serviceToken = request.headers['x-service-token'] as string;
      const serviceId = request.headers['x-service-id'] as string;

      if (!serviceToken || !serviceId) {
        reply.code(401).send({ 
          error: 'Service authentication required',
          message: 'Missing x-service-token or x-service-id headers'
        });
        return;
      }

      // Simple service token validation (in production, use JWT or similar)
      const expectedToken = this.generateServiceToken(serviceId);
      if (serviceToken !== expectedToken) {
        reply.code(401).send({ 
          error: 'Invalid service token',
          message: 'Service authentication failed'
        });
        return;
      }

      if (!this.allowedServices.has(serviceId)) {
        reply.code(403).send({ 
          error: 'Service not authorized',
          message: `Service ${serviceId} is not allowed to access this endpoint`
        });
        return;
      }

      // Add service info to request for further processing
      (request as any).serviceAuth = {
        serviceId,
        authenticated: true
      };

    } catch (error) {
      reply.code(500).send({ 
        error: 'Service authentication error',
        message: 'Internal authentication error'
      });
    }
  }

  private generateServiceToken(serviceId: string): string {
    // Simple HMAC-like token generation (use proper HMAC-SHA256 in production)
    return Buffer.from(`${serviceId}:${this.secretKey}`).toString('base64');
  }

  // Helper method to generate tokens for other services
  static generateTokenForService(serviceId: string, secretKey: string): string {
    return Buffer.from(`${serviceId}:${secretKey}`).toString('base64');
  }
}