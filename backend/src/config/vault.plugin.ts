import { FastifyPluginAsync } from 'fastify';
import fastifyPlugin from 'fastify-plugin';
import { VaultService } from '../infrastructure/services/vault.service.js';

const vaultPlugin: FastifyPluginAsync = async (fastify) => {
  try {
    // Create and initialize Vault service instance
    const vaultService = new VaultService(fastify);
    const initialized = await vaultService.initialize();

    if (initialized) {
      // Automatically migrate sensitive environment variables to Vault
      const sensitiveKeys = [
        'JWT_SECRET',
        'DB_PASSWORD',
        'GOOGLE_CLIENT_ID',
        'GOOGLE_CLIENT_SECRET',
        'VAULT_DEV_ROOT_TOKEN_ID',
      ];

      await vaultService.migrateEnvToVault(sensitiveKeys);
    }

    // Register Vault service for global access
    fastify.decorate('vault', vaultService);

  } catch (error: any) {
    fastify.log.error(`Failed to initialize Vault plugin: ${error.message}`);

    // Continue server execution even if error occurs (Vault is optional)
    fastify.log.warn('Vault is unavailable. Using environment variables instead.');
  }
};

export default fastifyPlugin(vaultPlugin, { name: 'vault-plugin' });
