import { User } from '../../domain/entities/User.js';
import { UserRepository } from '../ports/UserRepository.js';
import { HashingService } from '../ports/HashingService.js';
import { randomBytes } from 'crypto';

function encodeBase32(data: Uint8Array): string {
  const base32Char = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const padding = '=';
  let base32 = '';
  let buffer = 0;
  let bufferLength = 0;
  for (let i = 0; i < data.length; i++) {
    buffer <<= 8;
    buffer |= data[i];
    bufferLength += 8;

    while (5 <= bufferLength) {
      let index = buffer >>> (bufferLength - 5) & 0b11111;
      base32 += base32Char[index];
      bufferLength -= 5;
    }
  }
  if (0 < bufferLength) {
    buffer <<= (5 - bufferLength);
    let index = buffer & 0b11111;
    base32 += base32Char[index];
  }
  base32 += padding.repeat((8 - (base32.length % 8)) % 8);
  return base32;
} 

export class UserService {
  constructor(
    private userRepository: UserRepository,
    private hashingService: HashingService
  ) {}

  async createUser(email: string, password: string, isRegisteredPasswordArg = true, isConnectedWithGoogleArg = false): Promise<User> {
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
      isRegisteredPassword: isRegisteredPasswordArg,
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
      (user as any).displayName = updates.displayName;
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

  async connectAccountWithGoogle(email: string): Promise<void> {
    const user = await this.getUserByEmail(email);
    if (user.isRegisteredPassword === false) {
      throw new Error('dose not register password');
    }
    user.isConnectedWithGoogle = true;
    await this.userRepository.save(user);
  }

  async searchUsers(query: string, limit = 50, offset = 0, excludeUserId?: number): Promise<User[]> {
    if (!query.trim()) {
      return [];
    }
    // Try both methods for compatibility
    try {
      return await this.userRepository.searchByEmailOrDisplayName(query, limit, offset, excludeUserId);
    } catch {
      return this.userRepository.searchUsers(query, excludeUserId);
    }
  }

  async getAllUsers(limit = 50, offset = 0, excludeUserId?: number): Promise<User[]> {
    // Try both methods for compatibility
    try {
      return await this.userRepository.findAll(limit, offset, excludeUserId);
    } catch {
      return this.userRepository.findAllUsers(limit, offset, excludeUserId);
    }
  }
}
