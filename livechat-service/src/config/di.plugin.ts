import fp from "fastify-plugin";
import { FastifyInstance } from "fastify";
import { ChatController } from "../interface/controllers/ChatController.js";
import { ChatService } from "../application/services/ChatService.js";
import { FastifyJwtService } from "../infrastructure/services/FastifyJwtService.js";
import { HealthService } from "../application/services/HealthService.js";
import { ServiceAuth } from "../infrastructure/auth/ServiceAuth.js";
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
          return new HttpBlockRepository("https://user-service:3000");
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
          return new HttpUserRepository("https://user-service:3000");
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

    // Register service authentication
    container.register({
      serviceAuth: asValue(new ServiceAuth({
        allowedServices: ["pingpong-service", "user-service"],
        secretKey: process.env.SERVICE_SECRET_KEY || "development-secret-key-change-in-production"
      }))
    });

    fastify.decorate("diContainer", container);

    fastify.log.info("Dependency injection container configured");
  },
  {
    name: "diPlugin",
  }
);
