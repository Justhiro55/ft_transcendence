interface connectionData {
  [key: string]: {[key: string]: any}
}

export class WebsockeBroadCaster {
  private registerdSocket: connectionData = {};

  constructor() {}

  async broadcast(path: string, message: string | JSON): Promise<void> {
    if (!this.registerdSocket[path]) {
      return;
    }
    Object.keys(this.registerdSocket[path]).forEach((key: any) => {
      try {
        const socket = this.registerdSocket[path][key];
        if (socket.readyState === 1) {
          socket.send(message);
        } else if (socket.readyState !== 0) {
          this.unregister(key, path);
        }
      } catch (e) {
        console.log(e);
      }
    });
  }

  register(key: string, socket: any, path: string): void {
    if (!this.registerdSocket[path]) {
      this.registerdSocket[path] = {};
    }
    this.registerdSocket[path][key] = socket;
  }
  
  unregister(key: string, path: string) {
    delete this.registerdSocket[path][key];
  }
}
