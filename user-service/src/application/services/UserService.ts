import { User } from '../../domain/entities/User.js';
import { UserRepository } from '../ports/UserRepository.js';
import { HashingService } from '../ports/HashingService.js';

export class UserService {
  constructor(
    private userRepository: UserRepository,
    private hashingService: HashingService
  ) {}

  async createUser(email: string, password: string, isRegisterdPasswordArg = true, isConnectedWithGoogleArg = false): Promise<User> {
    const existingUser = await this.userRepository.findByEmail(email);
    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    const passwordHash = await this.hashingService.hash(password);
    const user = new User({
      email,
      passwordHash,
      isTwoFactorEnabled: false,
      twoFactorSecret: undefined,
      isRegisteredPassword: isRegisterdPasswordArg,
      isConnectedWithGoogle: isConnectedWithGoogleArg,
    });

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

  async isExistByEmail(email: string): Promise<boolean> {
    return await this.userRepository.isExistByEmail(email);
  }

  async updateUser(id: number, updates: Partial<{
    email: string; 
    password: string; 
    displayName: string; 
    avatar: string; 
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
      (user as any).displayName = updates.displayName;
    }

    if (updates.avatar !== undefined) {
      (user as any).avatar = updates.avatar;
    }

    await this.userRepository.save(user);
    return user;
  }

  async enableTwoFactor(id: number, secret: string): Promise<void> {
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
    if (user.isRegisterdPassword === false) {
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
}
