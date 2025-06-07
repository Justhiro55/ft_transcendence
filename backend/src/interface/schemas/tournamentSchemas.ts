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
          items: {
            type: 'object',
            properties: {
              id: { type: 'number' },
              alias: { type: 'string' },
              userId: { type: 'number', nullable: true }
            }
          }
        },
        matches: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              round: { type: 'number' },
              players: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'number' },
                    alias: { type: 'string' },
                    userId: { type: 'number', nullable: true }
                  }
                }
              },
              winnerId: { type: 'number', nullable: true },
              status: { type: 'string' },
              game: {
                type: 'object',
                nullable: true,
                properties: {
                  id: { type: 'string' },
                  status: { type: 'string' },
                  state: {
                    type: 'object',
                    nullable: true,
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
                        nullable: true,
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
        },
        currentRound: { type: 'number' },
        winnerId: { type: 'number', nullable: true },
        createdAt: { type: 'string' },
        updatedAt: { type: 'string' },
        nextMatch: {
          type: 'object',
          nullable: true,
          properties: {
            id: { type: 'string' },
            round: { type: 'number' },
            players: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'number' },
                  alias: { type: 'string' },
                  userId: { type: 'number', nullable: true }
                }
              }
            },
            status: { type: 'string' },
            winnerId: { type: 'number', nullable: true },
            nextMatchId: { type: 'string', nullable: true }
          }
        }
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

export const getCurrentRoundMatchesSchema = {
  description: 'Get all matches for the current round',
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
      description: 'Current round matches',
      type: 'object',
      properties: {
        matches: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              round: { type: 'number' },
              players: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'number' },
                    alias: { type: 'string' },
                    userId: { type: 'number', nullable: true }
                  }
                }
              },
              status: { type: 'string' },
              winnerId: { type: 'number', nullable: true },
              nextMatchId: { type: 'string', nullable: true },
              game: {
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
        },
        round: { type: 'number' },
        totalRounds: { type: 'number' },
        tournamentStatus: { type: 'string' }
      }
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
              players: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'number' },
                    alias: { type: 'string' },
                    userId: { type: 'number', nullable: true }
                  }
                }
              },
              status: { type: 'string' },
              winnerId: { type: 'number', nullable: true },
              nextMatchId: { type: 'string', nullable: true },
              gameId: { type: 'string', nullable: true },
              game: {
                type: 'object',
                nullable: true,
                additionalProperties: true
              }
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
              players: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'number' },
                    alias: { type: 'string' },
                    userId: { type: 'number', nullable: true }
                  }
                }
              },
              status: { type: 'string' },
              winnerId: { type: 'number', nullable: true },
              nextMatchId: { type: 'string', nullable: true },
              gameId: { type: 'string', nullable: true },
              game: {
                type: 'object',
                nullable: true,
                additionalProperties: true
              }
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
  },
  response: {
    200: {
      description: 'Match and game created successfully',
      type: 'object',
      properties: {
        match: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            round: { type: 'number' },
            status: { type: 'string' },
            winnerId: { type: 'number', nullable: true },
            nextMatchId: { type: 'string', nullable: true },
            gameId: { type: 'string', nullable: true },
            players: {
              type: 'array',
              items: { type: 'number' }
            }
          }
        },
        game: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            status: { type: 'string' },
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
            },
            metadata: { type: 'object', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        }
      }
    },
    400: {
      description: 'Invalid request - cannot create game for this match',
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    },
    404: {
      description: 'Tournament or match not found',
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    },
    409: {
      description: 'Match already has a game or tournament has other active matches',
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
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
  },
  response: {
    200: {
      description: 'Match result recorded successfully',
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        match: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            winnerId: { type: 'number' },
            status: { type: 'string' }
          }
        }
      }
    },
    400: {
      description: 'Invalid request',
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    },
    404: {
      description: 'Tournament or match not found',
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    }
  }
};

export const registerPlayerForTournamentSchema = {
  description: 'Register a player for a tournament',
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
    required: ['alias'],
    properties: {
      alias: {
        type: 'string',
        minLength: 3,
        maxLength: 20,
        pattern: '^[a-zA-Z0-9_-]+$',
        description: 'Player alias (3-20 characters, alphanumeric, underscore and hyphen allowed)'
      },
      userId: {
        type: 'number',
        nullable: true,
        description: 'Optional user ID to link with existing user'
      }
    }
  },
  response: {
    200: {
      description: 'Player registered successfully',
      type: 'object',
      properties: {
        id: { type: 'number' },
        alias: { type: 'string' },
        userId: { type: 'number', nullable: true },
        displayName: { type: 'string' }
      }
    },
    400: {
      description: 'Invalid request or alias already taken',
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    },
    404: {
      description: 'Tournament not found',
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    },
    409: {
      description: 'Alias already taken in this tournament',
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    }
  }
};

export const getTournamentPlayersSchema = {
  description: 'Get all players in a tournament',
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
      description: 'List of tournament players',
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'number' },
          alias: { type: 'string' },
          userId: { type: 'number', nullable: true },
          displayName: { type: 'string' }
        }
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
