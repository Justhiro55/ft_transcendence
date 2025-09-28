import { FastifyRequest, FastifyReply } from 'fastify';
import { TLSSocket } from 'tls';

export interface MTLSServiceAuthOptions {
  allowedServices: string[];
  requireClientCert: boolean;
}

export class MTLSServiceAuth {
  private allowedServices: Set<string>;
  private requireClientCert: boolean;

  constructor(options: MTLSServiceAuthOptions) {
    this.allowedServices = new Set(options.allowedServices);
    this.requireClientCert = options.requireClientCert;
  }

  async authenticate(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      // TLSソケットからクライアント証明書を取得
      const socket = request.raw.socket as TLSSocket;
      
      if (!socket.encrypted) {
        reply.code(400).send({
          error: 'TLS connection required',
          message: 'This endpoint requires an encrypted TLS connection'
        });
        return;
      }

      if (this.requireClientCert) {
        const clientCert = socket.getPeerCertificate();
        
        // クライアント証明書が提供されているかチェック
        if (!clientCert || Object.keys(clientCert).length === 0) {
          reply.code(401).send({
            error: 'Client certificate required',
            message: 'Valid client certificate must be provided for mTLS authentication'
          });
          return;
        }

        // 証明書が認証されているかチェック
        if (!socket.authorized) {
          reply.code(401).send({
            error: 'Client certificate verification failed',
            message: `Certificate verification error: ${socket.authorizationError}`
          });
          return;
        }

        // サービス名をCN（Common Name）から取得
        const serviceId = clientCert.subject?.CN;
        
        if (!serviceId) {
          reply.code(401).send({
            error: 'Invalid client certificate',
            message: 'Client certificate must have a valid Common Name (CN)'
          });
          return;
        }

        // 許可されたサービスリストにあるかチェック
        if (!this.allowedServices.has(serviceId)) {
          reply.code(403).send({
            error: 'Service not authorized',
            message: `Service ${serviceId} is not allowed to access this endpoint`
          });
          return;
        }

        // 証明書の有効期限チェック
        const now = new Date();
        const validFrom = new Date(clientCert.valid_from);
        const validTo = new Date(clientCert.valid_to);
        
        if (now < validFrom || now > validTo) {
          reply.code(401).send({
            error: 'Client certificate expired',
            message: 'Client certificate is not within its validity period'
          });
          return;
        }

        // リクエストにサービス認証情報を追加
        (request as any).serviceAuth = {
          serviceId,
          authenticated: true,
          certificateInfo: {
            subject: clientCert.subject,
            issuer: clientCert.issuer,
            serialNumber: clientCert.serialNumber,
            fingerprint: clientCert.fingerprint,
            validFrom: clientCert.valid_from,
            validTo: clientCert.valid_to
          }
        };

        // ログ出力（デバッグ用）
        request.log.info({
          serviceId,
          certificateFingerprint: clientCert.fingerprint,
          message: 'mTLS authentication successful'
        });

      } else {
        // クライアント証明書不要の場合でも、TLS接続であることを記録
        (request as any).serviceAuth = {
          authenticated: true,
          tlsOnly: true
        };
      }

    } catch (error) {
      request.log.error({ error }, 'mTLS authentication error');
      reply.code(500).send({
        error: 'Service authentication error',
        message: 'Internal mTLS authentication error'
      });
    }
  }

  // 現在接続中のクライアント証明書情報を取得するヘルパーメソッド
  static getClientCertInfo(request: FastifyRequest): any | null {
    const socket = request.raw.socket as TLSSocket;
    if (!socket.encrypted || !socket.authorized) {
      return null;
    }
    return socket.getPeerCertificate();
  }

  // 証明書のフィンガープリントを取得するヘルパーメソッド
  static getClientFingerprint(request: FastifyRequest): string | null {
    const certInfo = MTLSServiceAuth.getClientCertInfo(request);
    return certInfo?.fingerprint || null;
  }
}