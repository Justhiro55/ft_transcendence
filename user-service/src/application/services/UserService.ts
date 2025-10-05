import { User } from '../../domain/entities/User.js';
import { UserRepository } from '../ports/UserRepository.js';
import { HashingService } from '../ports/HashingService.js';
import { TOTPService } from '../services/TOTPService.js';
import { HtmlSanitizer } from '../../infrastructure/utils/sanitizer.js';
import { randomBytes } from 'crypto';

export class UserService {
  constructor(
    private userRepository: UserRepository,
    private hashingService: HashingService,
    private totpService: TOTPService
  ) { }

  private async generateDisplayNameFromEmail(email: string): Promise<string> {
    const localPart = email.split('@')[0];
    let baseName = localPart.replace(/[^a-zA-Z0-9_-]/g, '');

    // Ensure minimum 3 characters
    if (baseName.length < 3) {
      baseName = baseName.padEnd(3, '0');
    }

    let displayName = baseName;
    let counter = 1;

    // Find unique displayName by appending counter if needed
    while (await this.userRepository.findByDisplayName(displayName)) {
      displayName = `${baseName}${counter}`;
      counter++;
    }

    return displayName;
  }

  async createUser(email: string, password: string, isRegisteredPasswordArg = true, isConnectedWithGoogleArg = false, displayName?: string): Promise<User> {
    const existingUser = await this.userRepository.findByEmail(email);
    if (existingUser) {
      throw new Error('User with this email already exists');
    }
    const passwordHash = await this.hashingService.hash(password);

    const generatedDisplayName = displayName || await this.generateDisplayNameFromEmail(email);
    const sanitizedDisplayName = HtmlSanitizer.sanitizeDisplayName(generatedDisplayName);

    const user = new User({
      email,
      passwordHash,
      isTwoFactorEnabled: false,
      twoFactorSecret: undefined,
      isRegisteredPassword: isRegisteredPasswordArg,
      isConnectedWithGoogle: isConnectedWithGoogleArg,
    });

    (user as any).displayName = sanitizedDisplayName;

    await this.userRepository.save(user);
    return user;
  }

  async authenticateUser(email: string, password: string): Promise<User> {
    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      throw new Error('Invalid credentials');
    }

    const isValidPassword = await this.hashingService.compare(password, user.passwordHash);
    if (!isValidPassword) {
      throw new Error('Invalid credentials');
    }

    return user;
  }

  async auth2FA(email: string, sessionId: string, totpCode: number): Promise<User> {
    const intervalSec = 10;
    const user = await this.getUserByEmail(email);
    const now = new Date();
    if (typeof user.retryAfter !== 'undefined' && now < user.retryAfter) {
      throw { status: 403, message: "exceeded the limit"};
    }
    if (typeof user.retryAfter === 'undefined') {
      user.retryAfter = new Date(now.getTime() + (10 * 1000));
    } else {
      user.retryAfter = new Date(Math.max(user.retryAfter?.getTime(), now.getTime()) + (intervalSec * 1000));
    }
    await this.userRepository.save(user);
    if (typeof user.twoFactorSecret == 'undefined' || typeof user.sessionExpire == 'undefined') {
      throw { status: 400, message: "2fa is disable" }
    }
    if (user.sessionId != sessionId && now < user.sessionExpire) {
      throw { status: 403, message: "invalid session ID" };
    }
    if (this.totpService.getTotpCode(user.twoFactorSecret, -1) != totpCode &&
      this.totpService.getTotpCode(user.twoFactorSecret, 0) != totpCode &&
      this.totpService.getTotpCode(user.twoFactorSecret, 1) != totpCode
    ) {
      throw { status: 401, message: "invalid totp code" };
    }
    return user;
  }

  async getUserById(id: number): Promise<User> {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new Error('User not found');
    }
    return user;
  }

  async getUserByEmail(email: string): Promise<User> {
    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      throw new Error('User not found');
    }
    return user;
  }

  async getUserByDisplayName(displayName: string): Promise<User> {
    const user = await this.userRepository.findByDisplayName(displayName);
    if (!user) {
      throw new Error('User not found');
    }
    return user;
  }

  async isExistByEmail(email: string): Promise<boolean> {
    return await this.userRepository.isExistByEmail(email);
  }

  async updateUser(id: number, updates: Partial<{
    email: string;
    password: string;
    displayName: string;
    avatar: string;
    isTwoFactorEnabled: boolean
   }>): Promise<User> {
    const user = await this.getUserById(id);

    if (updates.email) {
      const existingUser = await this.userRepository.findByEmail(updates.email);
      if (existingUser && existingUser.id !== id) {
        throw new Error('Email is already in use');
      }
      user.email = updates.email;
    }

    if (updates.password) {
      user.passwordHash = await this.hashingService.hash(updates.password);
    }

    if (updates.displayName !== undefined) {
      // Sanitize display name to prevent XSS
      const sanitizedDisplayName = HtmlSanitizer.sanitizeDisplayName(updates.displayName);
      
      if (sanitizedDisplayName.length < 3 || sanitizedDisplayName.length > 20) {
        throw new Error('Display name must be between 3 and 20 characters');
      }
      
      const duplicate = await this.userRepository.findByDisplayName(sanitizedDisplayName);
      if (duplicate && duplicate.id !== id) {
        throw new Error('Display name is already taken');
      }
      
      (user as any).displayName = sanitizedDisplayName;
    }

    if (updates.avatar !== undefined) {
      (user as any).avatar = updates.avatar;
    }

    if (user.isTwoFactorEnabled !== updates.isTwoFactorEnabled) {
      if (updates.isTwoFactorEnabled) {
        let secret = new Uint8Array(20);
        crypto.getRandomValues(secret);
        user.enableTwoFactor(secret);
      } else {
        user.disableTwoFactor()
      }
    }

    await this.userRepository.save(user);
    return user;
  }

  async enableTwoFactor(id: number, secret: Uint8Array): Promise<void> {
    const user = await this.getUserById(id);
    user.isTwoFactorEnabled = true;
    user.twoFactorSecret = secret;
    await this.userRepository.save(user);
  }

  async disableTwoFactor(id: number): Promise<void> {
    const user = await this.getUserById(id);
    user.isTwoFactorEnabled = false;
    user.twoFactorSecret = null;
    await this.userRepository.save(user);
  }

  async searchUsers(query: string, excludeUserId?: number): Promise<User[]> {
    return this.userRepository.searchUsers(query, excludeUserId);
  }

  async getAllUsers(limit: number = 50, offset: number = 0, excludeUserId?: number): Promise<User[]> {
    return this.userRepository.findAllUsers(limit, offset, excludeUserId);
  }

  async connectAccountWithGoogle(email: string): Promise<void> {
    const user = await this.getUserByEmail(email);
    if (user.isRegisteredPassword === false) {
      throw new Error('dose not register password');
    }
    user.isConnectedWithGoogle = true;
    await this.userRepository.save(user);
  }

  async updateOnlineStatus(userId: number, isOnline: boolean): Promise<void> {
    await this.userRepository.updateOnlineStatus(userId, isOnline);
  }

  async getOnlineUsers(excludeUserId?: number): Promise<User[]> {
    return this.userRepository.findOnlineUsers(excludeUserId);
  }

  async setUserOffline(userId: number): Promise<void> {
    await this.updateOnlineStatus(userId, false);
  }

  async setUserOnline(userId: number): Promise<void> {
    await this.updateOnlineStatus(userId, true);
  }

  // ハートビート専用メソッド - アクティブ状態を維持
  async heartbeat(userId: number): Promise<void> {
    await this.userRepository.updateOnlineStatus(userId, true);
  }

  private getAfterMinutes(minutes: number): Date {
    const now = new Date();
    return new Date(now.getTime() + minutes * 60 * 1000);
  }

  getRandomString(length: number): string {
    let buf = randomBytes(length);
    return buf.toString('base64');
  }

  async makeSession(user: User): Promise<User> {
    let sessionId = crypto.randomUUID() + '-' + this.getRandomString(64);
    user.sessionId = sessionId;
    user.sessionExpire = this.getAfterMinutes(5);
    user.retryAfter = new Date();
    await this.userRepository.save(user);
    return user;
  }

  async disableSession(user: User): Promise<void> {
    if (user.sessionId) {
      user.sessionId = undefined;
      user.sessionExpire = undefined;
      user.retryAfter = undefined;
      this.userRepository.save(user);
    }
  }

  encodeBase32(buffer: Uint8Array): string {
    return this.totpService.encodeBase32(buffer);
  }
}
