import bcrypt from 'bcrypt';
import { HashingService } from '../ports/HashingService.js';

export class AuthService implements HashingService {
  private readonly saltRounds = 10;

  async hash(password: string): Promise<string> {
    return bcrypt.hash(password, this.saltRounds);
  }

  async compare(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  async hashPassword(password: string): Promise<string> {
    return this.hash(password);
  }

  async comparePassword(password: string, hash: string): Promise<boolean> {
    return this.compare(password, hash);
  }
}
