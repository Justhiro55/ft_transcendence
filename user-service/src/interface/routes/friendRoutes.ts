import {
  FastifyInstance,
  FastifyPluginOptions,
  FastifyRequest,
  FastifyReply,
} from "fastify";
import { FriendController } from "../controllers/FriendController.js";

interface AddFriendBody {
  friendId: number;
}

interface FriendIdParams {
  friendId: string;
}


export default async function friendRoutes(
  fastify: FastifyInstance,
  options: FastifyPluginOptions
) {
  const friendController = fastify.diContainer.resolve<FriendController>("friendController");
  
  fastify.log.info('Registering friend routes...');

  // Add friend (immediate friendship)
  fastify.post<{ Body: AddFriendBody }>(
    "/",
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: {
          type: "object",
          required: ["friendId"],
          properties: {
            friendId: { type: "number" },
          },
        },
      },
    },
    async (
      request: FastifyRequest<{ Body: AddFriendBody }>,
      reply: FastifyReply
    ) => {
      await friendController.addFriend(request, reply);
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
  fastify.get("/", {
    onRequest: [fastify.authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    await friendController.getFriends(request, reply);
  });

}
