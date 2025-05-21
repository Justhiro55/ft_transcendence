import { FastifyInstance } from 'fastify';
import { VaultService } from './vault.service.js';

export const registerVaultPlugin = async (fastifyInstance: FastifyInstance) => {
  if (fastifyInstance.hasDecorator('vault')) {
    return;
  }

  try {
    const vault = new VaultService(fastifyInstance);
    const initialized = await vault.initialize();

    fastifyInstance.decorate('vault', vault);

    if (initialized) {
      fastifyInstance.log.info('Vault service initialized successfully');
    } else {
      fastifyInstance.log.warn('Vault service is not available, using environment variables instead');
    }
  } catch (err) {
    fastifyInstance.log.error(`Vault initialization error: ${err}`);
    if (!fastifyInstance.hasDecorator('vault')) {
      const dummyVault = new VaultService(fastifyInstance);
      fastifyInstance.decorate('vault', dummyVault);
      fastifyInstance.log.warn('Using dummy Vault service, falling back to environment variables');
    }
  }
};
