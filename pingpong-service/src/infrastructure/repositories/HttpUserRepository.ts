import fetch from "node-fetch";
import https from "https";
import fs from "fs";
import { UserDTO } from "../../application/dto/UserDTO.js";
import { UserRepository } from "../../application/ports/UserRepository.js";

// CA証明書を使用した安全なHTTPS agent
const caCert = fs.readFileSync('/app/certs/ca.crt');
const httpsAgent = new https.Agent({
  ca: caCert,
  rejectUnauthorized: true,
});

const USER_SERVICE_BASE_URL =
  process.env.USER_SERVICE_BASE_URL || "https://user-service:3000";

export class HttpUserRepository implements UserRepository {

  constructor() {
  }

  async findById(userId: number, jwt: string): Promise<UserDTO | null> {
    const res = await fetch(
      `${USER_SERVICE_BASE_URL}/api/users/${userId}/profile`,
      {
        headers: {
          Authorization: `Bearer ${jwt}`,
        },
        agent: httpsAgent,
      }
    );
    if (!res.ok) return null;
    const user = await res.json();
    return user as UserDTO;
  }

  async findByDisplayName(displayName: string, jwt: string): Promise<UserDTO | null> {
    const res = await fetch(
      `${USER_SERVICE_BASE_URL}/api/users/${displayName}/user-profile`,
      {
        headers: {
          Authorization: `Bearer ${jwt}`,
        },
        agent: httpsAgent,
      }
    );
    if (!res.ok) return null;
    const user = await res.json();
    return user as UserDTO;
  }
}
