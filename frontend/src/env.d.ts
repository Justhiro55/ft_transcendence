/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_LIVECHAT_WEBSOCKET_URL: string;
  readonly VITE_PONG_WEBSOCKET_URL: string;
  readonly VITE_AUTH_ENABLED: string;
  readonly VITE_PONG_MAX_SCORE: string;
  readonly VITE_GOOGLE_CLIENT_ID: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
