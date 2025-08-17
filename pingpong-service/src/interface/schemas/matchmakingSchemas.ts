import { QueueType } from '../../domain/entities/MatchmakingQueue.js';

export const joinQueueSchema = {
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

export const leaveQueueSchema = {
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

export const getPlayersInQueueSchema = {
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

export const getRecentMatchesSchema = {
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
                items: { type: 'number' }
              },
              winner: { type: 'number', nullable: true },
              createdAt: { type: 'string', format: 'date-time' },
              status: { type: 'string' }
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

export const getMatchHistorySchema = {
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
      limit: { type: 'integer', minimum: 1, maximum: 100 },
      offset: { type: 'integer', minimum: 0 }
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
                items: { type: 'number' }
              },
              winner: { type: 'number', nullable: true },
              createdAt: { type: 'string', format: 'date-time' },
              status: { type: 'string' }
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

export const getPlayerStatsSchema = {
  params: {
    type: 'object',
    required: ['playerId'],
    properties: {
      playerId: { type: 'number' }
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
            playerId: { type: 'number' },
            totalMatches: { type: 'number' },
            wins: { type: 'number' },
            losses: { type: 'number' },
            winRate: { type: 'number' },
            averageSkill: { type: 'number' },
            currentSkill: { type: 'number' },
            rank: { type: 'number' },
            recentMatches: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  result: { type: 'string' },
                  opponent: { type: 'number' },
                  createdAt: { type: 'string', format: 'date-time' }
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
};

export const getLeaderboardSchema = {
  querystring: {
    type: 'object',
    properties: {
      limit: { type: 'integer', minimum: 1, maximum: 100 },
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
              rank: { type: 'number' },
              playerId: { type: 'number' },
              alias: { type: 'string' },
              skill: { type: 'number' },
              wins: { type: 'number' },
              losses: { type: 'number' },
              winRate: { type: 'number' }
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

export const updatePlayerSkillSchema = {
  params: {
    type: 'object',
    required: ['playerId'],
    properties: {
      playerId: { type: 'number' }
    }
  },
  body: {
    type: 'object',
    required: ['skill'],
    properties: {
      skill: { type: 'number', minimum: 0, maximum: 3000 }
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
            playerId: { type: 'number' },
            oldSkill: { type: 'number' },
            newSkill: { type: 'number' }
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
