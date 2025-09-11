import fetch from "node-fetch";
import { UserDTO } from "../../application/dto/UserDTO.js";
import { UserRepository } from "../../application/ports/UserRepository.js";

export class HttpUserRepository implements UserRepository {
  private userServiceUrl: string;

  constructor(userServiceUrl: string) {
    this.userServiceUrl = userServiceUrl;
  }

  async findById(userId: number, jwt: string): Promise<UserDTO | null> {
    const res = await fetch(`${this.userServiceUrl}/api/users/${userId}/profile`, {
      headers: {
        Authorization: `Bearer ${jwt}`,
      },
    });
    if (!res.ok) return null;
    const user = await res.json();
    return user as UserDTO;
  }
}
