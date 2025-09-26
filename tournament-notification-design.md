# トーナメント通知システム設計

## 概要
pingpongトーナメントで試合が始まる前にプレイヤーたちにチャット経由で通知を送信するシステムの実装。

## アーキテクチャ

### 1. システム通知用アカウント
- **Email**: `system@pingpong.internal`
- **表示名**: `🏆 Pingpong運営`
- **特徴**:
  - ログイン不可（isRegisteredPassword: false）
  - 常にオンライン表示
  - 専用のアバター画像

### 2. 通知フロー

```
[Pingpong Service] 
    ↓ (試合開始を検知)
    ↓ HTTP POST /api/chat/tournament-notification
[Livechat Service]
    ↓ (sendTournamentNotification)
    ↓ (既存のsendMessageをラップ)
[各プレイヤーへ通知送信]
```

### 3. 実装済みコンポーネント

#### Livechat Service

1. **ChatService.sendTournamentNotification**
   - 複数のプレイヤーに一括通知送信
   - 既存のsendMessageメソッドを再利用
   - システムアカウントIDは設定可能（デフォルト: 1）

2. **API エンドポイント**
   - `POST /api/chat/tournament-notification`
   - パラメータ:
     - `recipientIds`: 通知を受け取るユーザーIDの配列
     - `content`: 通知メッセージ内容
     - `tournamentId`: トーナメントID（オプション）
     - `matchId`: 試合ID（オプション）
     - `systemAccountId`: システムアカウントID（オプション、デフォルト: 1）

#### User Service

1. **シードデータ**
   - システム通知用アカウントを自動作成
   - `user-service/src/infrastructure/database/seed-data.ts`

## 次のステップ

### Pingpong Service側の実装が必要

```typescript
// TournamentService.tsに追加する例
private async sendChatNotification(
  tournamentId: number,
  userIds: number[],
  message: string,
  matchId?: string
): Promise<void> {
  try {
    // サービス認証用のトークンを生成
    const serviceId = 'pingpong-service';
    const secretKey = process.env.SERVICE_SECRET_KEY || 'development-secret-key-change-in-production';
    const serviceToken = Buffer.from(`${serviceId}:${secretKey}`).toString('base64');

    const response = await fetch('http://livechat-service:3002/api/chat/tournament-notification', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-service-id': serviceId,
        'x-service-token': serviceToken
      },
      body: JSON.stringify({
        recipientIds: userIds,
        content: message,
        tournamentId,
        matchId,
        systemAccountId: 1 // または環境変数から取得
      })
    });

    if (!response.ok) {
      console.error('Failed to send chat notification:', await response.text());
    }
  } catch (error) {
    console.error('Error sending chat notification:', error);
  }
}

// 試合開始時に呼び出す
async createGameForMatch(...) {
  // ... 既存のコード ...

  // チャット通知を送信
  const playerUserIds = await this.getPlayerUserIds(match.playerIds);
  await this.sendChatNotification(
    tournamentId,
    playerUserIds,
    `🎮 試合が始まります！\n${players.join(' vs ')}\n準備してください！`,
    matchId
  );

  // ... 既存のWebSocket通知も継続 ...
}
```

## メッセージタイプ

通知メッセージのタイプは `"tournament_notification"` として送信され、フロントエンドでは特別な表示（例：異なる背景色、アイコン表示）が可能。

## セキュリティ考慮事項

1. **サービス間認証**:
   - `/tournament-notification` エンドポイントはサービス間認証により保護
   - 許可されたサービス: `pingpong-service`, `user-service`
   - `x-service-id` と `x-service-token` ヘッダーが必要
   - 本番環境では環境変数 `SERVICE_SECRET_KEY` を適切に設定

2. **レート制限**: 大量の通知送信を防ぐためのレート制限の実装を検討

3. **権限チェック**: サービス認証により、認可されたサービスからのみアクセス可能

## 環境変数

```bash
# livechat-service
SERVICE_SECRET_KEY=your-super-secret-service-key-here

# pingpong-service（同じキーを使用）
SERVICE_SECRET_KEY=your-super-secret-service-key-here
```

## 利点

1. **既存機能の再利用**: sendMessageメソッドを使用することで、ブロック機能などの既存ロジックを活用
2. **拡張性**: 将来的に他の種類の通知（トーナメント終了、ランキング更新など）も同じ仕組みで送信可能
3. **履歴管理**: チャットメッセージとして保存されるため、通知履歴の確認が可能