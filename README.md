# Pong プロジェクト

このリポジトリには、Pong ゲームのバックエンドとフロントエンドのコードが含まれています。

## デプロイガイド

このプロジェクトは Docker Compose を使用してデプロイできます。

### Docker Compose を使用したデプロイ

プロジェクトのルートディレクトリで、以下のコマンドを実行します。

```bash
docker-compose up --build -d
```

これにより、バックエンドとフロントエンドの両方のサービスがビルドされ、バックグラウンドで実行されます。

### 個別のデプロイ

Docker Compose がうまく機能しない場合や、個別にデプロイしたい場合は、以下の手順に従ってください。

#### バックエンドのデプロイ

1. `backend` ディレクトリに移動します。
   ```bash
   cd backend
   ```
2. 依存関係をインストールします。
   ```bash
   npm install
   ```
3. アプリケーションをビルドします。
   ```bash
   npm run build
   ```
4. アプリケーションを起動します。
   ```bash
   npm start
   ```

#### フロントエンドのデプロイ

1. `frontend` ディレクトリに移動します。
   ```bash
   cd frontend
   ```
2. 依存関係をインストールします。
   ```bash
   npm install
   ```
3. アプリケーションをビルドします。
   ```bash
   npm run build
   ```
4. ビルドされたファイルをホスティングします（例: `dist` ディレクトリの内容を静的ファイルサーバーで提供）。
   ```bash
   # 例: serve コマンドを使用する場合 (別途インストールが必要: npm install -g serve)
   serve dist
   ```

## 開発ガイド

### Gitflow に従う

機能開発を行う際は、必ず `develop` ブランチからフィーチャーブランチを作成してください。これは Gitflow ワークフローに従うことを意味します。

1. `develop` ブランチに切り替えて、最新の状態に更新します。
   ```bash
   git checkout develop
   git pull origin develop
   ```
2. 新しいフィーチャーブランチを作成します。
   ```bash
   git checkout -b feature/your-feature-name
   ```
3. 開発が完了したら、フィーチャーブランチを `develop` ブランチにマージするためのプルリクエストを作成します。

### 環境設定

開発環境のセットアップについては、各コンポーネントのドキュメントを参照してください。

- **バックエンド**: `backend/README.md`
- **フロントエンド**: `frontend/README.md`

### テストの実行 (未完成)

- **バックエンドのテスト**: `backend/tests/` ディレクトリを参照してください。
- **フロントエンドのテスト**: `frontend/tests/` ディレクトリを参照してください。

### チームモジュール割り当て

| 番号 | モジュール名                                                         | 種別   | 担当者                |
|------|---------------------------------------------------------------------|--------|-----------------------|
| 1    | Web – バックエンドにフレームワークを使用                            | Major  | jongykim              |
| 2    | Web – フロントエンドをフレームワーク/ツールキットで構築            | Minor  | jongykim              |
| 3    | Web – バックエンドでデータベースを使用                              | Minor  | jongykim              |
| 4    | User Management – 標準的なユーザー管理・認証・トーナメント内ユーザー処理 | Major  | hhagiwar, risasada    |
| 5    | User Management – リモート認証の実装                                | Major  | nyousuke              |
| 6    | Cybersecurity – 2FA および JWT の実装                               | Major  | nyousuke, risasada    |
| 7    | Cybersecurity – WAF/ModSecurity + Vault の構成                      | Major  | (余裕次第)             |
| 8    | Gameplay & UX – ライブチャット                                      | Major  | hhagiwar, (nyousuke)    |
| 9    | DevOps – ELK（Elasticsearch, Logstash, Kibana）によるログ管理基盤     | Major  | jongykim              |
| 10   | DevOps – バックエンドのマイクロサービス設計                        | Major  | risasada              |
