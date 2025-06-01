export const createGameSchema = {
  description: 'Create a new game with specified players',
  tags: ['games'],
  body: {
    type: 'object',
    required: ['playerIds'],
    properties: {
      playerIds: {
        type: 'array',
        items: { type: 'number' },
        minItems: 2
      }
    }
  },
  response: {
    201: {
      description: 'Game created successfully',
      type: 'object',
      properties: {
        id: { type: 'string' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
        status: { type: 'string', enum: ['waiting', 'playing', 'finished'] },
        players: {
          type: 'array',
          items: { type: 'number' }
        },
        winner: { type: 'number', nullable: true },
        state: {
          type: 'object',
          properties: {
            players: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'number' },
                  score: { type: 'number' }
                }
              }
            },
            ball: {
              type: 'object',
              properties: {
                x: { type: 'number' },
                y: { type: 'number' },
                velocityX: { type: 'number' },
                velocityY: { type: 'number' }
              }
            },
            lastUpdate: { type: 'string', format: 'date-time' }
          }
        }
      }
    }
  }
};

export const updateScoreSchema = {
  description: 'Update score for a player in a game',
  tags: ['games'],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' }
    }
  },
  body: {
    type: 'object',
    required: ['playerId'],
    properties: {
      playerId: { type: 'string' },
      increment: { type: 'number', default: 1 }
    }
  },
  response: {
    200: {
      description: 'Score updated successfully',
      type: 'object',
      properties: {
        id: { type: 'string' },
        status: { type: 'string' },
        state: {
          type: 'object',
          properties: {
            players: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'number' },
                  score: { type: 'number' }
                }
              }
            },
            ball: {
              type: 'object',
              properties: {
                x: { type: 'number' },
                y: { type: 'number' },
                velocityX: { type: 'number' },
                velocityY: { type: 'number' }
              }
            },
            lastUpdate: { type: 'string', format: 'date-time' }
          }
        }
      }
    }
  }
};

export const endGameSchema = {
  description: 'End a game and set the winner',
  tags: ['games'],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' }
    }
  },
  body: {
    type: 'object',
    required: ['winnerId'],
    properties: {
      winnerId: { type: 'number' }
    }
  },
  response: {
    200: {
      description: 'Game ended successfully',
      type: 'object',
      properties: {
        id: { type: 'string' },
        status: { type: 'string', enum: ['finished'] },
        winner: { type: 'number' }
      }
    }
  }
};

export const finishGameSchema = {
  description: 'Finish a game and set winner',
  tags: ['games'],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' }
    }
  },
  body: {
    type: 'object',
    required: ['winnerId'],
    properties: {
      winnerId: { type: 'string' }
    }
  },
  response: {
    200: {
      description: 'Game finished successfully',
      type: 'object',
      properties: {
        id: { type: 'string' },
        status: { type: 'string' },
        winner: { type: 'number' }
      }
    },
    400: {
      description: 'Bad request - missing winnerId',
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    }
  }
};

export const gameIdParamSchema = {
  description: 'Get game by ID',
  tags: ['games'],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' }
    }
  },
  response: {
    200: {
      description: 'Game details',
      type: 'object',
      properties: {
        id: { type: 'string' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
        status: { type: 'string', enum: ['waiting', 'playing', 'finished'] },
        players: {
          type: 'array',
          items: { type: 'string' }
        },
        winner: { type: 'string', nullable: true }
      }
    }
  }
};

export const getAllGamesSchema = {
  description: 'Get all games',
  tags: ['games'],
  response: {
    200: {
      description: 'List of all games',
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          status: { type: 'string' }
        }
      }
    }
  }
};

export const getGamesByPlayerSchema = {
  description: 'Get games by player ID',
  tags: ['games'],
  params: {
    type: 'object',
    required: ['playerId'],
    properties: {
      playerId: { type: 'string' }
    }
  },
  response: {
    200: {
      description: 'List of games for the player',
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          status: { type: 'string' }
        }
      }
    }
  }
};

export const updateGameStateSchema = {
  description: 'Update game state',
  tags: ['games'],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' }
    }
  },
  body: {
    type: 'object',
    required: ['state'],
    properties: {
      state: {
        type: 'object',
        properties: {
          players: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'number' },
                score: { type: 'number' }
              }
            }
          },
          ball: {
            type: 'object',
            properties: {
              x: { type: 'number' },
              y: { type: 'number' },
              velocityX: { type: 'number' },
              velocityY: { type: 'number' }
            }
          }
        }
      }
    }
  },
  response: {
    200: {
      description: 'Game state updated successfully',
      type: 'object',
      properties: {
        id: { type: 'string' },
        state: {
          type: 'object',
          properties: {
            players: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'number' },
                  score: { type: 'number' }
                }
              }
            },
            ball: {
              type: 'object',
              properties: {
                x: { type: 'number' },
                y: { type: 'number' },
                velocityX: { type: 'number' },
                velocityY: { type: 'number' }
              }
            },
            lastUpdate: { type: 'string', format: 'date-time' }
          }
        }
      }
    }
  }
};

export const deleteGameSchema = {
  description: 'Delete a game',
  tags: ['games'],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' }
    }
  },
  response: {
    204: {
      description: 'Game deleted successfully',
      type: 'null'
    }
  }
};

export const getActiveGameByPlayerSchema = {
  description: 'Get active game for player',
  tags: ['games'],
  params: {
    type: 'object',
    required: ['playerId'],
    properties: {
      playerId: { type: 'string' }
    }
  },
  response: {
    200: {
      description: 'Active game for the player',
      type: 'object',
      properties: {
        id: { type: 'string' },
        status: { type: 'string' },
        players: {
          type: 'array',
          items: { type: 'number' }
        }
      }
    },
    404: {
      description: 'No active game found',
      type: 'object',
      properties: {
        message: { type: 'string' },
        playerId: { type: 'number' },
        games: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              status: { type: 'string' }
            }
          }
        }
      }
    }
  }
};

export const startGameSchema = {
  description: 'Start a game',
  tags: ['games'],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' }
    }
  },
  response: {
    200: {
      description: 'Game started successfully',
      type: 'object',
      properties: {
        id: { type: 'string' },
        status: { type: 'string' },
        players: {
          type: 'array',
          items: { type: 'number' }
        }
      }
    }
  }
};
