import { FastifyInstance } from 'fastify';
import { MatchmakingController } from '../controllers/MatchmakingController.js';
import { QueueType } from '../../domain/entities/MatchmakingQueue.js';

const joinQueueSchema = {
  body: {
    type: 'object',
    required: ['playerId', 'queueType'],
    properties: {
      playerId: { type: 'number' },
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
            id: { type: 'number' },
            player: {
              type: 'object',
              properties: {
                id: { type: 'number' },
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
    },
    404: {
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
      playerId: { type: 'number' },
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
            id: { type: 'number' },
            player: {
              type: 'object',
              properties: {
                id: { type: 'number' },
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
              id: { type: 'number' },
              player: {
                type: 'object',
                properties: {
                  id: { type: 'number' },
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
                    id: { type: 'number' },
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
      playerId: { type: 'number' }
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
                    id: { type: 'number' },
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

export default async function matchmakingRoutes(fastify: FastifyInstance): Promise<void> {
  const matchmakingController = fastify.diContainer.resolve('matchmakingController');

  fastify.post('/queue/join', {
    schema: {
      description: 'Join a matchmaking queue',
      tags: ['matchmaking'],
      body: {
        type: 'object',
        required: ['playerId', 'queueType'],
        properties: {
          playerId: { type: 'number' },
          queueType: { type: 'string', enum: Object.values(QueueType) },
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
                id: { type: 'number' },
                player: {
                  type: 'object',
                  properties: {
                    id: { type: 'number' },
                    alias: {
                      type: 'object',
                      properties: {
                        value: { type: 'string' }
                      }
                    }
                  }
                },
                skill: { type: 'number' },
                joinedAt: { type: 'string', format: 'date-time' },
                queueType: { type: 'string' }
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
        },
        404: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: { type: 'string' }
          }
        }
      }
    }
  }, matchmakingController.joinQueue.bind(matchmakingController));

  fastify.post('/queue/leave', {
    schema: {
      description: 'Leave a matchmaking queue',
      tags: ['matchmaking'],
      body: {
        type: 'object',
        required: ['playerId', 'queueType'],
        properties: {
          playerId: { type: 'number' },
          queueType: { type: 'string', enum: Object.values(QueueType) }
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
                id: { type: 'number' },
                player: {
                  type: 'object',
                  properties: {
                    id: { type: 'number' },
                    alias: {
                      type: 'object',
                      properties: {
                        value: { type: 'string' }
                      }
                    }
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
        },
        404: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: { type: 'string' }
          }
        }
      }
    }
  }, matchmakingController.leaveQueue.bind(matchmakingController));

  fastify.get('/queue/:queueType', {
    schema: {
      description: 'Get all players in a queue',
      tags: ['matchmaking'],
      params: {
        type: 'object',
        required: ['queueType'],
        properties: {
          queueType: { type: 'string', enum: Object.values(QueueType) }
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
                  id: { type: 'number' },
                  player: {
                    type: 'object',
                    properties: {
                      id: { type: 'number' },
                      alias: {
                        type: 'object',
                        properties: {
                          value: { type: 'string' }
                        }
                      }
                    }
                  },
                  skill: { type: 'number' },
                  joinedAt: { type: 'string', format: 'date-time' }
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
    }
  }, matchmakingController.getPlayersInQueue.bind(matchmakingController));

  fastify.get('/matches/recent', {
    schema: {
      description: 'Get recent matches',
      tags: ['matchmaking'],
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
                        id: { type: 'number' },
                        alias: {
                          type: 'object',
                          properties: {
                            value: { type: 'string' }
                          }
                        }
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
    }
  }, matchmakingController.getRecentMatches.bind(matchmakingController));

  fastify.get('/matches/players/:playerId', {
    schema: {
      description: 'Get matches for a player',
      tags: ['matchmaking'],
      params: {
        type: 'object',
        required: ['playerId'],
        properties: {
          playerId: { type: 'number' }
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
                        id: { type: 'number' },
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
    }
  }, matchmakingController.getPlayerMatches.bind(matchmakingController));
}
