export const createTournamentSchema = {
  description: 'Create a new tournament',
  tags: ['tournaments'],
  body: {
    type: 'object',
    required: ['name'],
    properties: {
      name: { type: 'string', minLength: 1 }
    }
  },
  response: {
    201: {
      description: 'Tournament created successfully',
      type: 'object',
      properties: {
        id: { type: 'number' },
        name: { type: 'string' },
        status: { type: 'string' }
      }
    },
    400: {
      description: 'Invalid request',
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    }
  }
};

export const tournamentIdParamSchema = {
  description: 'Get tournament by ID',
  tags: ['tournaments'],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' }
    }
  },
  response: {
    200: {
      description: 'Tournament details',
      type: 'object',
      properties: {
        id: { type: 'number' },
        name: { type: 'string' },
        status: { type: 'string' },
        players: {
          type: 'array',
          items: { type: 'number' }
        },
        matches: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              round: { type: 'number' },
              playerIds: {
                type: 'array',
                items: { type: 'number' }
              },
              winnerId: { type: 'number' },
              status: { type: 'string' }
            }
          }
        },
        currentRound: { type: 'number' }
      }
    },
    404: {
      description: 'Tournament not found',
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    }
  }
};

export const tournamentPlayerIdParamSchema = {
  description: 'Get tournaments by player ID',
  tags: ['tournaments'],
  params: {
    type: 'object',
    required: ['playerId'],
    properties: {
      playerId: { type: 'string' }
    }
  },
  response: {
    200: {
      description: 'List of tournaments for the player',
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'number' },
          name: { type: 'string' },
          status: { type: 'string' }
        }
      }
    }
  }
};

export const tournamentStatusParamSchema = {
  description: 'Get tournaments by status',
  tags: ['tournaments'],
  params: {
    type: 'object',
    required: ['status'],
    properties: {
      status: { type: 'string', enum: ['registration', 'ongoing', 'finished'] }
    }
  },
  response: {
    200: {
      description: 'List of tournaments with specified status',
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'number' },
          name: { type: 'string' },
          status: { type: 'string' }
        }
      }
    }
  }
};

export const tournamentPlayerSchema = {
  description: 'Player operations for tournament',
  tags: ['tournaments'],
  body: {
    type: 'object',
    required: ['playerId'],
    properties: {
      playerId: { type: 'string' }
    }
  },
  response: {
    200: {
      description: 'Tournament details after player operation',
      type: 'object',
      properties: {
        id: { type: 'number' },
        players: {
          type: 'array',
          items: { type: 'number' }
        }
      }
    }
  }
};

export const tournamentMatchIdParamSchema = {
  description: 'Match operations within tournament',
  tags: ['tournaments'],
  params: {
    type: 'object',
    required: ['id', 'matchId'],
    properties: {
      id: { type: 'number' },
      matchId: { type: 'string' }
    }
  },
  response: {
    200: {
      description: 'Tournament details after match operation',
      type: 'object',
      properties: {
        id: { type: 'number' },
        matches: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              gameId: { type: 'string', nullable: true },
              round: { type: 'number' },
              playerIds: {
                type: 'array',
                items: { type: 'number' }
              },
              winnerId: { type: 'number', nullable: true },
              nextMatchId: { type: 'string', nullable: true },
              gameDetails: {
                type: 'object',
                nullable: true,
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
          }
        }
      }
    }
  }
};

export const tournamentWinnerSchema = {
  description: 'Set match winner in tournament',
  tags: ['tournaments'],
  body: {
    type: 'object',
    required: ['winnerId'],
    properties: {
      winnerId: { type: 'number' }
    }
  },
  response: {
    200: {
      description: 'Tournament details after setting winner',
      type: 'object',
      properties: {
        id: { type: 'number' },
        matches: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              winnerId: { type: 'number', nullable: true },
              status: { type: 'string' }
            }
          }
        }
      }
    }
  }
};

export const getAllTournamentsSchema = {
  description: 'Get all tournaments',
  tags: ['tournaments'],
  response: {
    200: {
      description: 'List of all tournaments',
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'number' },
          name: { type: 'string' },
          status: { type: 'string' }
        }
      }
    }
  }
};

export const deleteTournamentSchema = {
  description: 'Delete a tournament',
  tags: ['tournaments'],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' }
    }
  },
  response: {
    200: {
      description: 'Tournament deleted successfully',
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' }
      }
    },
    404: {
      description: 'Tournament not found',
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    }
  }
};

export const addPlayerToTournamentSchema = {
  description: 'Add a player to a tournament',
  tags: ['tournaments'],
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
      playerId: { type: 'string' }
    }
  },
  response: {
    200: {
      description: 'Player added successfully',
      type: 'object',
      properties: {
        message: { type: 'string' },
        tournamentId: { type: 'number' },
        playerId: { type: 'number' }
      }
    }
  }
};

export const removePlayerFromTournamentSchema = {
  description: 'Remove a player from a tournament',
  tags: ['tournaments'],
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
      playerId: { type: 'string' }
    }
  }
};

export const startTournamentSchema = {
  description: 'Start a tournament',
  tags: ['tournaments'],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' }
    }
  },
  response: {
    200: {
      description: 'Tournament started successfully',
      type: 'object',
      properties: {
        message: { type: 'string' },
        tournamentId: { type: 'number' },
        status: { type: 'string' }
      }
    }
  }
};

export const getNextMatchSchema = {
  description: 'Get the next match to be played',
  tags: ['tournaments'],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' }
    }
  },
  response: {
    200: {
      description: 'Next match information',
      type: 'object',
      properties: {
        match: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            round: { type: 'number' },
            playerIds: { type: 'array', items: { type: 'number' } },
            status: { type: 'string' }
          }
        },
        players: { type: 'array', items: { type: 'number' } }
      }
    }
  }
};

export const getCurrentRoundMatchesSchema = {
  description: 'Get all matches for the current round',
  tags: ['tournaments'],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' }
    }
  }
};

export const announceTournamentMatchesSchema = {
  description: 'Get tournament matchmaking announcement',
  tags: ['tournaments'],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' }
    }
  },
  response: {
    200: {
      description: 'Tournament matchmaking announcement',
      type: 'object',
      properties: {
        currentMatches: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              round: { type: 'number' },
              playerIds: { type: 'array', items: { type: 'number' } },
              status: { type: 'string' }
            }
          }
        },
        nextMatches: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              round: { type: 'number' },
              playerIds: { type: 'array', items: { type: 'number' } },
              status: { type: 'string' }
            }
          }
        },
        round: { type: 'number' },
        totalRounds: { type: 'number' }
      }
    }
  }
};

export const createGameForMatchSchema = {
  description: 'Create a game for a match',
  tags: ['tournaments'],
  params: {
    type: 'object',
    required: ['id', 'matchId'],
    properties: {
      id: { type: 'string' },
      matchId: { type: 'string' }
    }
  }
};

export const setMatchResultSchema = {
  description: 'Record match result',
  tags: ['tournaments'],
  params: {
    type: 'object',
    required: ['id', 'matchId'],
    properties: {
      id: { type: 'string' },
      matchId: { type: 'string' }
    }
  },
  body: {
    type: 'object',
    required: ['winnerId'],
    properties: {
      winnerId: { type: 'string' }
    }
  }
};
