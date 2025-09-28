import { UserDTO } from "../dto/UserDTO.js";

export interface UserRepository {
  findById(userId: number, jwt: string): Promise<UserDTO | null>;
  findByDisplayName(displayName: string, jwt: string): Promise<UserDTO | null>;
}
