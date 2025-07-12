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
