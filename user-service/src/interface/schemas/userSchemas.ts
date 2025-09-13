import { kMaxLength } from 'buffer';
import { FastifySchema } from 'fastify';

export const registerSchema: FastifySchema = {
  tags: ['users'],
  description: 'Register a new user account',
  body: {
    type: 'object',
    required: ['email', 'password'],
    properties: {
      email: {
        type: 'string',
        format: 'email'
      },
      password: {
        type: 'string',
        minLength: 8
      }
    }
  },
  response: {
    201: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        userId: { type: 'number' }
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

export const loginSchema: FastifySchema = {
  tags: ['users'],
  description: 'Login with user credentials',
  body: {
    type: 'object',
    required: ['email', 'password'],
    properties: {
      email: {
        type: 'string',
        format: 'email'
      },
      password: {
        type: 'string'
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        token: { type: 'string' },
        user: {
          type: 'object',
          properties: {
            id: { type: 'number' },
            email: { type: 'string' }
          }
        }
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
        message: { type: 'string' },
        sessionJwt: { type: 'string' },
      }
    },
    403: {
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    }
  }
};

export const auth2FASchema: FastifySchema = {
  tags: ['users'],
  description: 'Login with user credentials',
  body: {
    type: 'object',
    required: ['sessionJwt', 'TOTPCode'],
    properties: {
      email: {
        type: 'string',
        format: 'email'
      },
      credential: {
        type: 'string',
      },
      sessionJwt: {
        type: 'string'
      }, 
      TOTPCode: {
        type: 'number'
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        token: { type: 'string' },
        user: {
          type: 'object',
          properties: {
            id: { type: 'number' },
            email: { type: 'string' }
          }
        }
      }
    },
    400: {
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    },
    403: {
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    }
  }
};

export const loginWithGoogleSchema: FastifySchema = {
  tags: ['users'],
  description: 'Login with Google JWT token1',
  body: {
    type: 'object',
    required: ['credential'],
    properties: {
      credential: {
        type: 'string'
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        token: { type: 'string' },
        user: {
          type: 'object',
          properties: {
            id: { type: 'number' },
            email: { type: 'string' }
          }
        }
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
        message: { type: 'string' },
        sessionJwt: { type: 'string' },
      }
    },
    403: {
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    },
    409: {
      type: 'object',
      properties: {
        email: { type: 'string' },
        message: { type: 'string' }
      }
    }
  }
};

export const connectAccountSchema: FastifySchema = {
  tags: ['users'],
  description: 'Connect already exist account with Google',
  body: {
    type: 'object',
    required: ['credential'],
    properties: {
      password: {
        type: 'string'
      },
      credential: {
        type: 'string'
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        token: { type: 'string' },
        user: {
          type: 'object',
          properties: {
            id: { type: 'number' },
            email: { type: 'string' }
          }
        }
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
        message: { type: 'string' },
        sessionJwt: { type: 'string' },
      }
    },
  }
};

export const getUserProfileSchema: FastifySchema = {
  tags: ['users'],
  description: 'Get current user profile',
  response: {
    200: {
      type: 'object',
      properties: {
        id: { type: 'number' },
        email: { type: 'string' },
        displayName: {type: 'string'},
        avatar: {type: 'string'},
        isTwoFactorEnabled: { type: 'boolean' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' }
      }
    }
  }
};

export const updateUserProfileSchema: FastifySchema = {
  tags: ['users'],
  description: 'Update user profile',
  body: {
    type: 'object',
    minProperties: 1,
    properties: {
      email: {
        type: 'string',
        format: 'email'
      },
      password: {
        type: 'string',
        minLength: 8
      },
      displayName: {
        type: 'string',
        maxLength: 30
      },
      avatar: {type: 'string'},
      isTwoFactorEnabled: {
        type: 'boolean'
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        id: { type: 'number' },
        email: { type: 'string' },
        secret: { type: 'string' },
        message: { type: 'string' }
      }
    }
  }
};

export const getUserByIdSchema: FastifySchema = {
  tags: ['users'],
  description: 'Get user by ID (for internal service use)',
  params: {
    type: 'object',
    properties: {
      id: { type: 'number' }
    },
    required: ['id']
  },
  response: {
    200: {
      type: 'object',
      properties: {
        id: { type: 'number' },
        email: { type: 'string' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' }
      }
    },
    404: {
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    }
  }
};

export const getMyPlayersSchema: FastifySchema = {
  tags: ['users'],
  description: 'Get all players owned by the current user',
  response: {
    200: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'number' },
          alias: { type: 'string' },
          userId: { type: 'number' }
        }
      }
    }
  }
};
