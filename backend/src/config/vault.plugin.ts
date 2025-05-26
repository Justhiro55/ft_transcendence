import { FastifyPluginAsync } from 'fastify';
import fastifyPlugin from 'fastify-plugin';
import { VaultService } from '../infrastructure/services/vault.service.js';

const vaultPlugin: FastifyPluginAsync = async (fastify) => {
  try {
    const vaultService = new VaultService(fastify);
    const initialized = await vaultService.initialize();

    if (initialized) {
      const sensitiveKeys = [
        'JWT_SECRET',
        'DB_PASSWORD',
        'GOOGLE_CLIENT_ID',
        'GOOGLE_CLIENT_SECRET',
        'VAULT_DEV_ROOT_TOKEN_ID',
      ];

      await vaultService.migrateEnvToVault(sensitiveKeys);
    }

    fastify.decorate('vault', vaultService);

  } catch (error: any) {
    fastify.log.error(`Failed to initialize Vault plugin: ${error.message}`);
    fastify.log.warn('Vault is unavailable. Using environment variables instead.');
  }
};

export default fastifyPlugin(vaultPlugin, { name: 'vault-plugin' });
