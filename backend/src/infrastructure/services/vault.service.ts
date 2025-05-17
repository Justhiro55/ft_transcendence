import axios from 'axios';
import { FastifyInstance } from 'fastify';

/**
 * Class for managing secrets through Vault service
 */
export class VaultService {
  private vaultAddr: string;
  private vaultToken: string;
  private fastify: FastifyInstance;
  private initialized: boolean = false;

  constructor(fastify: FastifyInstance) {
    this.fastify = fastify;
    // @ts-ignore: Type definition issue with fastify-env plugin
    this.vaultAddr = fastify.config.VAULT_ADDR || 'http://vault:8200';
    // @ts-ignore: Type definition issue with fastify-env plugin
    this.vaultToken = fastify.config.VAULT_DEV_ROOT_TOKEN_ID || 'root';
  }

  /**
   * Get vault initialization status
   */
  isInitialized(): boolean {
    return this.initialized;
  }

  /**
   * Initialize Vault connection
   */
  async initialize(): Promise<boolean> {
    try {
      // Check Vault status
      const health = await axios.get(`${this.vaultAddr}/v1/sys/health`, {
        validateStatus: () => true
      });

      if (health.status === 200 || health.status === 429) {
        this.initialized = true;
        this.fastify.log.info('Connected to Vault service.');
        return true;
      } else {
        this.fastify.log.warn(`Unable to connect to Vault service. Status code: ${health.status}`);
        return false;
      }
    } catch (error) {
      this.fastify.log.error(`Vault initialization error: ${error}`);
      return false;
    }
  }

  /**
   * Store a secret value
   */
  async setSecret(path: string, key: string, value: string): Promise<boolean> {
    if (!this.initialized) {
      this.fastify.log.warn('Vault is not initialized. Using local environment variables.');
      return false;
    }

    try {
      await axios.post(
        `${this.vaultAddr}/v1/secret/data/${path}`,
        { data: { [key]: value } },
        {
          headers: { 'X-Vault-Token': this.vaultToken }
        }
      );
      return true;
    } catch (error) {
      this.fastify.log.error(`Vault secret storage error: ${error}`);
      return false;
    }
  }

  /**
   * Retrieve a secret value
   */
  async getSecret(path: string, key: string): Promise<string | null> {
    if (!this.initialized) {
      this.fastify.log.warn('Vault is not initialized. Using local environment variables.');
      // @ts-ignore: Type definition issue with fastify-env plugin
      return this.fastify.config[key] || null;
    }

    try {
      const response = await axios.get(`${this.vaultAddr}/v1/secret/data/${path}`, {
        headers: { 'X-Vault-Token': this.vaultToken }
      });

      const data = response.data.data.data;
      return data[key] || null;
    } catch (error) {
      this.fastify.log.error(`Vault secret retrieval error: ${error}`);
      // Fall back to environment variables if error occurs
      // @ts-ignore: Type definition issue with fastify-env plugin
      return this.fastify.config[key] || null;
    }
  }

  /**
   * Store multiple secret values
   */
  async setSecrets(path: string, secrets: Record<string, string>): Promise<boolean> {
    if (!this.initialized) {
      this.fastify.log.warn('Vault is not initialized. Using local environment variables.');
      return false;
    }

    try {
      await axios.post(
        `${this.vaultAddr}/v1/secret/data/${path}`,
        { data: secrets },
        {
          headers: { 'X-Vault-Token': this.vaultToken }
        }
      );
      return true;
    } catch (error) {
      this.fastify.log.error(`Vault multiple secrets storage error: ${error}`);
      return false;
    }
  }

  /**
   * Retrieve multiple secret values
   */
  async getSecrets(path: string): Promise<Record<string, string> | null> {
    if (!this.initialized) {
      this.fastify.log.warn('Vault is not initialized. Using local environment variables.');
      return null;
    }

    try {
      const response = await axios.get(`${this.vaultAddr}/v1/secret/data/${path}`, {
        headers: { 'X-Vault-Token': this.vaultToken }
      });

      return response.data.data.data || null;
    } catch (error) {
      this.fastify.log.error(`Vault multiple secrets retrieval error: ${error}`);
      return null;
    }
  }

  /**
   * Migrate environment variables to Vault
   * Useful when moving from development to production environment
   */
  async migrateEnvToVault(sensitiveKeys: string[]): Promise<boolean> {
    if (!this.initialized) {
      this.fastify.log.warn('Vault is not initialized. Skipping migration.');
      return false;
    }

    const secrets: Record<string, string> = {};
    sensitiveKeys.forEach(key => {
      // @ts-ignore: Type definition issue with fastify-env plugin
      const value = this.fastify.config[key];
      if (value) {
        secrets[key] = value;
      }
    });

    if (Object.keys(secrets).length === 0) {
      this.fastify.log.warn('No environment variables to migrate.');
      return false;
    }

    try {
      const result = await this.setSecrets('env', secrets);
      if (result) {
        this.fastify.log.info(`${Object.keys(secrets).length} environment variables migrated to Vault.`);
      }
      return result;
    } catch (error) {
      this.fastify.log.error(`Environment variables migration error: ${error}`);
      return false;
    }
  }
}
