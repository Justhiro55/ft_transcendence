import fp from "fastify-plugin";
import { FastifyInstance } from "fastify";
import { ChatController } from "../interface/controllers/ChatController.js";
import { ChatService } from "../application/services/ChatService.js";
import { FastifyJwtService } from "../infrastructure/services/FastifyJwtService.js";
import { HealthService } from "../application/services/HealthService.js";
import {
  createContainer,
  asClass,
  asFunction,
  asValue,
  Lifetime,
  AwilixContainer,
} from "awilix";
import { PrismaMessageRepository } from "../infrastructure/repositories/PrismaMessageRepository.js";
import { PrismaGameInviteRepository } from "../infrastructure/repositories/PrismaGameInviteRepository.js";
import { HttpBlockRepository } from "../infrastructure/repositories/HttpBlockRepository.js";
import { HttpUserRepository } from "../infrastructure/repositories/HttpUserRepository.js";
import { HttpTournamentRepository } from "../infrastructure/repositories/HttpTournamentRepository.js";
import { PrismaClient } from "../generated/prisma/index.js";
import { MTLSServiceAuth } from "../infrastructure/auth/MTLSServiceAuth.js";

declare module "fastify" {
  interface FastifyInstance {
    diContainer: AwilixContainer;
  }
}

export let container: AwilixContainer;

export default fp(
  async (fastify: FastifyInstance) => {
    container = createContainer();

    container.register({
      prisma: asFunction(
        () => {
          return new PrismaClient();
        },
        {
          lifetime: Lifetime.SCOPED,
        }
      ),
    });

    container.register({
      messageRepository: asFunction(
        ({ prisma }) => {
          return new PrismaMessageRepository(prisma);
        },
        {
          lifetime: Lifetime.SCOPED,
        }
      ),
      blockRepository: asFunction(
        ({}) => {
          return new HttpBlockRepository();
        },
        {
          lifetime: Lifetime.SINGLETON,
        }
      ),
      gameInviteRepository: asFunction(
        ({ prisma }) => {
          return new PrismaGameInviteRepository(prisma);
        },
        {
          lifetime: Lifetime.SCOPED,
        }
      ),
      userRepository: asFunction(
        () => {
          return new HttpUserRepository();
        },
        {
          lifetime: Lifetime.SINGLETON,
        }
      ),
      tournamentRepository: asFunction(
        () => {
          return new HttpTournamentRepository();
        },
        {
          lifetime: Lifetime.SINGLETON,
        }
      ),
    });

    container.register({
      jwtService: asFunction(
        () => {
          return new FastifyJwtService(fastify);
        },
        {
          lifetime: Lifetime.SINGLETON,
        }
      ),
      healthService: asFunction(
        ({ prisma }) => {
          return new HealthService(prisma);
        },
        {
          lifetime: Lifetime.SCOPED,
        }
      ),
      chatService: asClass(ChatService, {
        lifetime: Lifetime.SCOPED,
        injectionMode: "CLASSIC",
      }),
    });

    container.register({
      chatController: asClass(ChatController, {
        lifetime: Lifetime.SINGLETON,
        injectionMode: "CLASSIC",
      }),
    });

    // Authentication services
    container.register({
      mtlsAuth: asFunction(
        () => {
          return new MTLSServiceAuth({
            allowedServices: ['pingpong-service', 'user-service', 'gateway'],
            requireClientCert: true
          });
        },
        {
          lifetime: Lifetime.SINGLETON,
        }
      ),
    });

    fastify.decorate("diContainer", container);

    fastify.log.info("Dependency injection container configured");
  },
  {
    name: "diPlugin",
  }
);
