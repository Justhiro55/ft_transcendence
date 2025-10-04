import { UserDTO } from "../dto/UserDTO.js";

export interface UserRepository {
  findById(userId: number, jwt: string): Promise<UserDTO | null>;
  isSystemAccout(userId: number, jwt: string): Promise<UserDTO | null>;
}
