import * as crypto from 'crypto';

export class TOTPService {
  private truncate(buffer: Uint8Array): number {
    let offset = buffer[buffer.length - 1] & 0b1111;
    let p = ((buffer[offset] & 0x7f) << 24 |
      (buffer[offset + 1] & 0xff) << 16 |
      (buffer[offset + 2] & 0xff) << 8 |
      (buffer[offset + 3] & 0xff) << 0
    );
    return p;
  }

  private hotp(k: Uint8Array, c: Uint8Array, length: number = 6): number {
    const hmac = crypto.createHmac('sha1', k);
    hmac.update(c);
    const hash = new Uint8Array(hmac.digest());
    return (this.truncate(hash) % (10 ** length));
  }

  private getNowUi8A(diff: number, peirodSec: number = 30) {
    let now = Math.floor(new Date().getTime() / 1000 / peirodSec) + diff;
    let buffer = new Uint8Array(8);
    for (let i = 0; i < buffer.length; i++) {
      buffer[buffer.length - 1 - i] = now & 0xff;
      now >>= 8;
    }
    return buffer;
  }

  getTotpCode(seacret: Uint8Array, diff: number = 0, length = 6): number {
    const totp = this.hotp(seacret, this.getNowUi8A(diff), length);
    return totp;
  }

  encodeBase32(data: Uint8Array): string {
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

}
