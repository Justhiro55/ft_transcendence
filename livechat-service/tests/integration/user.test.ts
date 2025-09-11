import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildTestApp } from '../utils/app.js';
import { generateTestEmail } from '../utils/test-utils.js';

describe('User API Endpoints', () => {
  let app: any;
  let authToken: string | null = null;
  let testUserId: number;
  let testUserEmail: string;
  let testUserPassword: string;

  beforeAll(async () => {
    app = await buildTestApp();

    // Initial user registration for tests that need authentication/existing user
    testUserEmail = generateTestEmail('initialuser');
    testUserPassword = 'password12345';

    const registerResponse = await app.inject({
      method: 'POST',
      url: '/api/users/register',
      payload: {
        email: testUserEmail,
        password: testUserPassword
      }
    });

    if (registerResponse.statusCode === 201) {
      const body = JSON.parse(registerResponse.payload);
      testUserId = body.userId;

      const loginResponse = await app.inject({
        method: 'POST',
        url: '/api/users/login',
        payload: {
          email: testUserEmail,
          password: testUserPassword
        }
      });

      if (loginResponse.statusCode === 200) {
        authToken = JSON.parse(loginResponse.payload).token;
      }
    }
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  describe('POST /api/users/register', () => {
    it('should register a new user', async () => {
      const newTestUserEmail = generateTestEmail('usertest');
      const newTestUserPassword = 'password12345';

      const response = await app.inject({
        method: 'POST',
        url: '/api/users/register',
        payload: {
          email: newTestUserEmail,
          password: newTestUserPassword
        }
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('message', 'User registered successfully');
      expect(body).toHaveProperty('userId');
      expect(body).not.toHaveProperty('passwordHash');
    });

    it('should reject registration with duplicate email', async () => {
      // This test will use the user registered in beforeAll, or create a new one
      const duplicateEmail = generateTestEmail('duplicate');

      const firstResponse = await app.inject({
        method: 'POST',
        url: '/api/users/register',
        payload: {
          email: duplicateEmail,
          password: 'password12345'
        }
      });

      expect(firstResponse.statusCode).toBe(201);

      const secondResponse = await app.inject({
        method: 'POST',
        url: '/api/users/register',
        payload: {
          email: duplicateEmail,
          password: 'password12345'
        }
      });

      expect(secondResponse.statusCode).toBe(409);

      const body = JSON.parse(secondResponse.payload);
      expect(body).toHaveProperty('error');
    });

    it('should reject registration with invalid email', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/users/register',
        payload: {
          email: 'invalid-email',
          password: 'password12345'
        }
      });

      expect(response.statusCode).toBe(400);
    });

    it('should reject registration with short password', async () => {
      const testEmail = generateTestEmail('shortpass');

      const response = await app.inject({
        method: 'POST',
        url: '/api/users/register',
        payload: {
          email: testEmail,
          password: '123'
        }
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('POST /api/users/login', () => {
    it('should login with valid credentials', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/users/login',
        payload: {
          email: testUserEmail,
          password: testUserPassword
        }
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('token');
      expect(body).toHaveProperty('user');
      expect(body.user).toHaveProperty('id', testUserId);
      expect(body.user).toHaveProperty('email', testUserEmail);

      authToken = body.token;
    });

    it('should reject login with invalid email', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/users/login',
        payload: {
          email: 'nonexistent@example.com',
          password: 'password12345'
        }
      });

      expect(response.statusCode).toBe(401);

      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('error');
    });

    it('should reject login with invalid password', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/users/login',
        payload: {
          email: testUserEmail,
          password: 'wrongpassword'
        }
      });

      expect(response.statusCode).toBe(401);

      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('error');
    });
  });

  describe('GET /api/users/profile', () => {
    it('should get user profile with valid token', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/users/profile',
        headers: {
          authorization: `Bearer ${authToken}`
        }
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('id', testUserId);
      expect(body).toHaveProperty('email', testUserEmail);
      expect(body).toHaveProperty('isTwoFactorEnabled');
      expect(body).toHaveProperty('createdAt');
      expect(body).toHaveProperty('updatedAt');
      expect(body).not.toHaveProperty('passwordHash');
    });

    it('should reject request without token', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/users/profile'
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('PUT /api/users/profile', () => {
    it('should update user email', async () => {
      const newEmail = generateTestEmail('updated');

      const response = await app.inject({
        method: 'PUT',
        url: '/api/users/profile',
        headers: {
          authorization: `Bearer ${authToken}`
        },
        payload: {
          email: newEmail
        }
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('id', testUserId);
      expect(body).toHaveProperty('email', newEmail);
      expect(body).toHaveProperty('message', 'Profile updated successfully');

      testUserEmail = newEmail;
    });

    it('should update user password', async () => {
      const newPassword = 'newpassword12345';

      const response = await app.inject({
        method: 'PUT',
        url: '/api/users/profile',
        headers: {
          authorization: `Bearer ${authToken}`
        },
        payload: {
          password: newPassword
        }
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);
      expect(body).toHaveProperty('message', 'Profile updated successfully');

      const loginResponse = await app.inject({
        method: 'POST',
        url: '/api/users/login',
        payload: {
          email: testUserEmail,
          password: newPassword
        }
      });

      expect(loginResponse.statusCode).toBe(200);
    });

    it('should reject update without authentication', async () => {
      const response = await app.inject({
        method: 'PUT',
        url: '/api/users/profile',
        payload: {
          email: 'newemail@example.com'
        }
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('GET /api/users/me/players', () => {
    it('should get user players (initially empty)', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/users/me/players',
        headers: {
          authorization: `Bearer ${authToken}`
        }
      });

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.payload);
      expect(Array.isArray(body)).toBe(true);
    });

    it('should reject request without authentication', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/users/me/players'
      });

      expect(response.statusCode).toBe(401);
    });
  });
});
