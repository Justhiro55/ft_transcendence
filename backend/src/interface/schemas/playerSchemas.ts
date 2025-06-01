const idPattern = '^[1-9][0-9]*$';
const aliasPattern = '^[a-zA-Z0-9_]+$';

export const registerSchema = {
  description: 'Register a new player',
  tags: ['players'],
  body: {
    type: 'object',
    required: ['alias', 'password'],
    properties: {
      alias: { type: 'string', minLength: 3, maxLength: 20, pattern: aliasPattern },
      password: { type: 'string', minLength: 8 }
    }
  },
  response: {
    201: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        alias: { type: 'string' },
        id: { type: 'number' }
      }
    },
    400: {
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    },
    409: {
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    }
  }
};

export const loginSchema = {
  description: 'Login with player credentials',
  tags: ['players'],
  body: {
    type: 'object',
    required: ['alias', 'password'],
    properties: {
      alias: { type: 'string' },
      password: { type: 'string' }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        token: { type: 'string' }
      }
    },
    400: {
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    },
    401: {
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    }
  }
};

export const getPlayerSchema = {
  description: 'Get player by ID',
  tags: ['players'],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        id: { type: 'number' },
        alias: { type: 'string' },
        isTwoFactorEnabled: { type: 'boolean' }
      }
    }
  }
};

export const updatePlayerSchema = {
  description: 'Update player information',
  tags: ['players'],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' }
    }
  },
  body: {
    type: 'object',
    minProperties: 1,
    properties: {
      alias: { type: 'string', minLength: 3, maxLength: 20, pattern: aliasPattern },
      isTwoFactorEnabled: { type: 'boolean' }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        id: { type: 'number' },
        alias: { type: 'string' },
        isTwoFactorEnabled: { type: 'boolean' },
        message: { type: 'string' }
      }
    }
  }
};

export const deletePlayerSchema = {
  description: 'Delete player',
  tags: ['players'],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        id: { type: 'number' }
      }
    }
  }
};

export const getAllPlayersSchema = {
  description: 'Get all players',
  tags: ['players'],
  response: {
    200: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'number' },
          alias: { type: 'string' },
          isTwoFactorEnabled: { type: 'boolean' }
        }
      }
    }
  }
};
