import { FastifyInstance } from 'fastify';
import { MatchmakingController } from '../controllers/MatchmakingController.js';
import { QueueType } from '../../domain/entities/MatchmakingQueue.js';

const joinQueueSchema = {
  body: {
    type: 'object',
    required: ['playerId', 'queueType'],
    properties: {
      playerId: { type: 'string' },
      queueType: {
        type: 'string',
        enum: Object.values(QueueType)
      },
      skill: { type: 'number' },
      preferences: {
        type: 'object',
        properties: {
          maps: {
            type: 'array',
            items: { type: 'string' }
          },
          powerUps: { type: 'boolean' }
        }
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            player: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                alias: {
                  type: 'object',
                  properties: {
                    value: { type: 'string' }
                  }
                },
                isTwoFactorEnabled: { type: 'boolean' }
              }
            },
            skill: { type: 'number' },
            joinedAt: { type: 'string', format: 'date-time' },
            type: { type: 'string' },
            preferences: {
              type: 'object',
              properties: {
                maps: {
                  type: 'array',
                  items: { type: 'string' }
                },
                powerUps: { type: 'boolean' }
              }
            }
          }
        }
      }
    },
    400: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        error: { type: 'string' }
      }
    }
  }
};

const leaveQueueSchema = {
  body: {
    type: 'object',
    required: ['playerId', 'queueType'],
    properties: {
      playerId: { type: 'string' },
      queueType: {
        type: 'string',
        enum: Object.values(QueueType)
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            player: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                alias: {
                  type: 'object',
                  properties: {
                    value: { type: 'string' }
                  }
                },
                isTwoFactorEnabled: { type: 'boolean' }
              }
            },
            skill: { type: 'number' },
            joinedAt: { type: 'string', format: 'date-time' },
            type: { type: 'string' }
          }
        }
      }
    },
    404: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        error: { type: 'string' }
      }
    },
    400: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        error: { type: 'string' }
      }
    }
  }
};

const getPlayersInQueueSchema = {
  params: {
    type: 'object',
    required: ['queueType'],
    properties: {
      queueType: {
        type: 'string',
        enum: Object.values(QueueType)
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              player: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  alias: {
                    type: 'object',
                    properties: {
                      value: { type: 'string' }
                    }
                  },
                  isTwoFactorEnabled: { type: 'boolean' }
                }
              },
              skill: { type: 'number' },
              joinedAt: { type: 'string', format: 'date-time' },
              type: { type: 'string' }
            }
          }
        }
      }
    },
    400: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        error: { type: 'string' }
      }
    }
  }
};

const getRecentMatchesSchema = {
  querystring: {
    type: 'object',
    properties: {
      limit: { type: 'integer', minimum: 1, maximum: 100 }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              players: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    alias: {
                      type: 'object',
                      properties: {
                        value: { type: 'string' }
                      }
                    },
                    isTwoFactorEnabled: { type: 'boolean' }
                  }
                }
              },
              queueType: { type: 'string' },
              createdAt: { type: 'string', format: 'date-time' }
            }
          }
        }
      }
    },
    400: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        error: { type: 'string' }
      }
    }
  }
};

const getPlayerMatchesSchema = {
  params: {
    type: 'object',
    required: ['playerId'],
    properties: {
      playerId: { type: 'string' }
    }
  },
  querystring: {
    type: 'object',
    properties: {
      limit: { type: 'integer', minimum: 1, maximum: 100 }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              players: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    alias: {
                      type: 'object',
                      properties: {
                        value: { type: 'string' }
                      }
                    },
                    isTwoFactorEnabled: { type: 'boolean' }
                  }
                }
              },
              queueType: { type: 'string' },
              createdAt: { type: 'string', format: 'date-time' }
            }
          }
        }
      }
    },
    400: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        error: { type: 'string' }
      }
    }
  }
};

export default function matchmakingRoutes(
  fastify: FastifyInstance,
  opts: any,
  done: () => void
) {
  const matchmakingController = fastify.diContainer.resolve<MatchmakingController>('matchmakingController');

  // 매치메이킹 큐 참가
  fastify.post('/join', { schema: { ...joinQueueSchema, tags: ['matchmaking'] } }, matchmakingController.joinQueue.bind(matchmakingController));

  // 매치메이킹 큐 나가기
  fastify.post('/leave', { schema: { ...leaveQueueSchema, tags: ['matchmaking'] } }, matchmakingController.leaveQueue.bind(matchmakingController));

  // 큐에 있는 플레이어 목록 조회
  fastify.get('/queue/:queueType', { schema: { ...getPlayersInQueueSchema, tags: ['matchmaking'] } }, matchmakingController.getPlayersInQueue.bind(matchmakingController));

  // 최근 매치 목록 조회
  fastify.get('/matches', { schema: { ...getRecentMatchesSchema, tags: ['matchmaking'] } }, matchmakingController.getRecentMatches.bind(matchmakingController));

  // 특정 플레이어의 매치 목록 조회
  fastify.get('/matches/player/:playerId', { schema: { ...getPlayerMatchesSchema, tags: ['matchmaking'] } }, matchmakingController.getPlayerMatches.bind(matchmakingController));

  done();
}
