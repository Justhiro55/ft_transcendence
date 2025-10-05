import { FastifyInstance } from "fastify";
import { UserController } from "../controllers/UserController.js";
import {
  registerSchema,
  loginSchema,
  auth2FASchema,
  getUserProfileSchema,
  updateUserProfileSchema,
  getMyPlayersSchema,
  loginWithGoogleSchema,
  connectAccountSchema,
} from "../schemas/userSchemas.js";

export const autoPrefix = "/users";

export default async function (fastify: FastifyInstance, options: any) {
  const userController = fastify.diContainer.resolve("userController");

  fastify.log.info("Registering user routes...");

  fastify.post(
    "/register",
    { schema: registerSchema },
    userController.register.bind(userController)
  );
  fastify.post(
    "/login",
    { schema: loginSchema },
    userController.login.bind(userController)
  );
  fastify.post(
    "/loginWithGoogle",
    { schema: loginWithGoogleSchema },
    userController.loginWithGoogle.bind(userController)
  );
  fastify.post(
    "/auth2FA",
    { schema: auth2FASchema },
    userController.auth2FA.bind(userController)
  );
  fastify.put(
    "/connectAccountWithGoogle",
    { schema: connectAccountSchema },
    userController.connectAccountWithGoogle.bind(userController)
  );

  fastify.get(
    "/profile",
    {
      onRequest: [fastify.authenticate],
      schema: getUserProfileSchema,
    },
    userController.getProfile.bind(userController)
  );

  fastify.put(
    "/profile",
    {
      onRequest: [fastify.authenticate],
      schema: updateUserProfileSchema,
    },
    userController.updateProfile.bind(userController)
  );

  fastify.get(
    "/me/players",
    {
      onRequest: [fastify.authenticate],
      schema: getMyPlayersSchema,
    },
    userController.getMyPlayers.bind(userController)
  );

  fastify.log.info("User routes registered successfully!");

  // Get user profile by ID (for viewing other users' profiles)
  fastify.get(
    "/:userId/profile",
    {
      onRequest: [fastify.authenticate],
      schema: {
        params: {
          type: "object",
          required: ["userId"],
          properties: {
            userId: { type: "string", pattern: "^[0-9]+$" },
          },
        },
      },
    },
    userController.getUserProfile.bind(userController)
  );

  // Get user profile by displayName (for viewing other users' profiles)
  fastify.get(
    "/:displayName/user-profile",
    {
      onRequest: [fastify.authenticate],
      schema: {
        params: {
          type: "object",
          required: ["displayName"],
          properties: {
            displayName: { type: "string", pattern: "^[a-zA-Z0-9_-]{3,20}$" },
          },
        },
      },
    },
    userController.getUserProfileByDisplayName.bind(userController)
  );

  // Update user profile
  fastify.put(
    "/me/profile",
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: {
          type: "object",
          properties: {
            displayName: { type: "string", maxLength: 50 },
            avatar: { type: "string", maxLength: 255 },
          },
        },
      },
    },
    userController.updateUserProfile.bind(userController)
  );

  // Search users for friends
  fastify.get(
    "/search",
    {
      onRequest: [fastify.authenticate],
      schema: {
        querystring: {
          type: "object",
          properties: {
            q: { type: "string", minLength: 1 },
          },
          required: ["q"],
        },
      },
    },
    userController.searchUsers.bind(userController)
  );

  // Get all users (for development/testing)
  fastify.get(
    "/",
    {
      onRequest: [fastify.authenticate],
      schema: {
        querystring: {
          type: "object",
          properties: {
            limit: { type: "number", minimum: 1, maximum: 100, default: 50 },
            offset: { type: "number", minimum: 0, default: 0 },
          },
        },
      },
    },
    userController.getAllUsers.bind(userController)
  );

  // Update online status
  fastify.put(
    "/me/online-status",
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: {
          type: "object",
          required: ["isOnline"],
          properties: {
            isOnline: { type: "boolean" },
          },
        },
      },
    },
    userController.updateOnlineStatus.bind(userController)
  );

  // Get online users
  fastify.get(
    "/online",
    {
      onRequest: [fastify.authenticate],
      schema: {
        response: {
          200: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "number" },
                email: { type: "string" },
                displayName: { type: "string" },
                avatar: { type: "string" },
                isOnline: { type: "boolean" },
                lastSeen: { type: "string" },
              },
            },
          },
        },
      },
    },
    userController.getOnlineUsers.bind(userController)
  );

  // Heartbeat endpoint
  fastify.post(
    "/me/heartbeat",
    {
      onRequest: [fastify.authenticate],
      schema: {
        response: {
          200: {
            type: "object",
            properties: {
              message: { type: "string" },
              timestamp: { type: "string" },
            },
          },
        },
      },
    },
    userController.heartbeat.bind(userController)
  );
}
