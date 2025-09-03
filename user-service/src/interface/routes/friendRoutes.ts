import {
  FastifyInstance,
  FastifyPluginOptions,
  FastifyRequest,
  FastifyReply,
} from "fastify";
import { container } from "../../config/di.plugin.js";
import { FriendController } from "../controllers/FriendController.js";

interface SendFriendRequestBody {
  receiverId: number;
}

interface RequestIdParams {
  requestId: string;
}

interface FriendIdParams {
  friendId: string;
}

interface SearchUsersQuerystring {
  query?: string;
}

export default async function friendRoutes(
  fastify: FastifyInstance,
  options: FastifyPluginOptions
) {
  const friendController =
    container.resolve<FriendController>("friendController");

  // Send friend request
  fastify.post<{ Body: SendFriendRequestBody }>(
    "/request",
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: {
          type: "object",
          required: ["receiverId"],
          properties: {
            receiverId: { type: "number" },
          },
        },
      },
    },
    async (
      request: FastifyRequest<{ Body: SendFriendRequestBody }>,
      reply: FastifyReply
    ) => {
      await friendController.sendFriendRequest(request, reply);
    }
  );

  // Accept friend request
  fastify.post<{ Params: RequestIdParams }>(
    "/request/:requestId/accept",
    {
      onRequest: [fastify.authenticate],
      schema: {
        params: {
          type: "object",
          required: ["requestId"],
          properties: {
            requestId: { type: "string", pattern: "^[0-9]+$" },
          },
        },
      },
    },
    async (
      request: FastifyRequest<{ Params: RequestIdParams }>,
      reply: FastifyReply
    ) => {
      await friendController.acceptFriendRequest(request, reply);
    }
  );

  // Decline friend request
  fastify.post<{ Params: RequestIdParams }>(
    "/request/:requestId/decline",
    {
      onRequest: [fastify.authenticate],
      schema: {
        params: {
          type: "object",
          required: ["requestId"],
          properties: {
            requestId: { type: "string", pattern: "^[0-9]+$" },
          },
        },
      },
    },
    async (
      request: FastifyRequest<{ Params: RequestIdParams }>,
      reply: FastifyReply
    ) => {
      await friendController.declineFriendRequest(request, reply);
    }
  );

  // Remove friend
  fastify.delete<{ Params: FriendIdParams }>(
    "/:friendId",
    {
      onRequest: [fastify.authenticate],
      schema: {
        params: {
          type: "object",
          required: ["friendId"],
          properties: {
            friendId: { type: "string", pattern: "^[0-9]+$" },
          },
        },
      },
    },
    async (
      request: FastifyRequest<{ Params: FriendIdParams }>,
      reply: FastifyReply
    ) => {
      await friendController.removeFriend(request, reply);
    }
  );

  // Get friends list
  fastify.get("/", async (request: FastifyRequest, reply: FastifyReply) => {
    await friendController.getFriends(request, reply);
  });

  // Get friend requests
  fastify.get(
    "/requests",
    { onRequest: [fastify.authenticate] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      await friendController.getFriendRequests(request, reply);
    }
  );

  // Search users
  fastify.get<{ Querystring: SearchUsersQuerystring }>(
    "/search",
    {
      onRequest: [fastify.authenticate],
      schema: {
        querystring: {
          type: "object",
          properties: {
            query: { type: "string", minLength: 2 },
          },
        },
      },
    },
    async (
      request: FastifyRequest<{ Querystring: SearchUsersQuerystring }>,
      reply: FastifyReply
    ) => {
      await friendController.searchUsers(request, reply);
    }
  );
}
