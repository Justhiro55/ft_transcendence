# セキュリティレビュー: Livechat Proxy 実装の問題点と改善提案

**作成日**: 2025-01-28  
**対象コード**: Gateway Livechat Proxy 実装  
**重要度**: 🔴 **Critical** - 本番環境へのデプロイ前に対応必須

---

## 📋 エグゼクティブサマリー

提案されたlivechat-proxyコードには、**重大なセキュリティリスク**と**アーキテクチャ上の問題**が存在します。特に、TLS証明書検証の無効化とディレクトリトラバーサルの脆弱性は、本番環境において深刻なセキュリティインシデントを引き起こす可能性があります。

### 主要なリスク
- **MITM攻撃への脆弱性** - TLS検証無効化
- **ディレクトリトラバーサル** - 証明書パス探索の問題
- **リソースリーク** - Pool管理の不適切な実装
- **アーキテクチャの複雑化** - 既存パターンからの逸脱

---

## 🚨 検出された問題

### 1. セキュリティ上の重大な問題

#### 1.1 TLS証明書検証の無効化（Critical）

**問題のコード:**
```javascript
connect: {
  rejectUnauthorized: false  // ⚠️ TLS検証を無効化
}
```

**リスク:**
- Man-in-the-Middle（MITM）攻撃に対して完全に無防備
- 通信内容の盗聴・改ざんが可能
- 本番環境での使用は絶対に禁止すべき

**影響範囲:**
- ユーザー認証情報の漏洩
- チャット内容の盗聴
- ゲーム招待トークンの窃取

#### 1.2 ディレクトリトラバーサルの脆弱性（High）

**問題のコード:**
```javascript
const candidateCaPaths = [
  LIVECHAT_SERVICE_CA_CERT_PATH,
  "/app/certs/ca.crt",
  path.resolve(process.cwd(), "certs/ca.crt"),
  path.resolve(process.cwd(), "../certs/ca.crt"),  // ⚠️ 親ディレクトリを探索
];
```

**リスク:**
- 攻撃者が偽の証明書を配置可能な場所を拡大
- ファイルシステムの予期しない場所へのアクセス
- コンテナ外部へのアクセスの可能性

#### 1.3 HTTP へのダウングレード（Medium）

**問題のコード:**
```javascript
if (ca && parsed.protocol === "http:") {
  logger.warn(
    { originalUrl: rawUrl },
    "Detected CA certificate for livechat service, upgrading proxy connection to HTTPS"
  );
  parsed.protocol = "https:";
}
```

**リスク:**
- 設定ミスによる平文通信の可能性
- プロトコルの自動変更による予期しない動作

### 2. アーキテクチャ上の問題

#### 2.1 既存パターンとの不整合

**現在の実装（全サービス共通）:**
```javascript
// シンプルで一貫性のある実装
fastify.register(proxy, {
  upstream: SERVICE_URL,
  prefix: "/api/path",
  rewritePrefix: "/api",
  http2: false,
});
```

**提案されたコード:**
- 独自のPool管理
- 複雑なキャッシングロジック
- カスタムエラーハンドリング

**問題点:**
- 保守性の低下
- デバッグの困難性増大
- 他のサービスとの一貫性の欠如

#### 2.2 リソース管理の問題

**問題のコード:**
```javascript
cachedConfig?.undici.destroy();
cachedConfig = {
  upstream,
  undici: new Pool(upstream, poolOptions),
};
```

**リスク:**
- 競合状態の発生可能性
- メモリリーク
- 接続プールの不適切な破棄

### 3. コードの複雑性

提案されたコードは約120行であるのに対し、既存の実装は15行程度で同等の機能を実現しています。

---

## ✅ 推奨される改善案

### 方法1: 既存パターンの維持（推奨）

```typescript
// gateway/interface/http/routes/chat/chatRoutes.ts
import { FastifyInstance } from "fastify";
import proxy from "@fastify/http-proxy";

const LIVECHAT_SERVICE_BASE_URL =
  process.env.LIVECHAT_SERVICE_BASE_URL || "https://livechat-service:3000";

export async function chatRoutes(fastify: FastifyInstance) {
  // 既存の他のサービスと同じパターンを使用
  fastify.register(proxy, {
    upstream: LIVECHAT_SERVICE_BASE_URL,
    prefix: "/livechat/api",
    rewritePrefix: "/api",
    http2: false,
    websocket: true,
  });
}
```

### 方法2: TLS設定が必要な場合

```typescript
// Docker環境での推奨設定
// docker-compose.yml で設定
environment:
  - NODE_EXTRA_CA_CERTS=/app/certs/ca.crt
  - NODE_TLS_REJECT_UNAUTHORIZED=1  # 常に1（検証を有効化）
```

### 方法3: カスタム証明書が必要な場合

```typescript
import { Agent } from 'undici';
import fs from 'fs';

// 証明書パスは環境変数で固定
const CA_CERT_PATH = process.env.CA_CERT_PATH || '/app/certs/ca.crt';

function createSecureProxy(fastify: FastifyInstance) {
  let undiciOptions = {};
  
  if (fs.existsSync(CA_CERT_PATH)) {
    const ca = fs.readFileSync(CA_CERT_PATH);
    undiciOptions = {
      connect: {
        ca,
        rejectUnauthorized: true,  // 必ずtrue
      },
    };
  }

  return fastify.register(proxy, {
    upstream: LIVECHAT_SERVICE_BASE_URL,
    prefix: "/livechat/api",
    rewritePrefix: "/api",
    http2: false,
    undici: undiciOptions,
  });
}
```

---

## 🛡️ セキュリティベストプラクティス

### 1. 証明書管理
- ✅ 証明書パスは環境変数で固定
- ✅ Docker Secretsまたは環境変数で管理
- ❌ ファイルシステムの探索は禁止
- ❌ 親ディレクトリへのアクセスは禁止

### 2. TLS設定
- ✅ `rejectUnauthorized` は常に `true`
- ✅ 本番環境では証明書検証を必須化
- ✅ `NODE_EXTRA_CA_CERTS` 環境変数を活用
- ❌ TLS検証の無効化は絶対に禁止

### 3. プロキシ設定
- ✅ `@fastify/http-proxy` の標準機能を使用
- ✅ 既存パターンとの一貫性を維持
- ❌ カスタムPool管理は避ける
- ❌ 不必要な複雑性は導入しない

---

## 📊 リスクマトリックス

| 問題 | 重要度 | 発生可能性 | 影響 | 対応優先度 |
|------|--------|------------|------|------------|
| TLS検証無効化 | Critical | High | 全通信の盗聴・改ざん可能 | **即時対応必須** |
| ディレクトリトラバーサル | High | Medium | 証明書の偽装可能 | **リリース前対応必須** |
| リソースリーク | Medium | Low | サービス停止の可能性 | **次回リリースで対応** |
| アーキテクチャ不整合 | Low | N/A | 保守性の低下 | **リファクタリング時対応** |

---

## 🔧 実装チェックリスト

- [ ] TLS検証が有効化されている（`rejectUnauthorized: true`）
- [ ] 証明書パスが固定されている（環境変数使用）
- [ ] ディレクトリトラバーサルが不可能
- [ ] 既存のプロキシパターンと一貫性がある
- [ ] エラーハンドリングが適切
- [ ] リソース管理が適切
- [ ] ログ出力が適切
- [ ] テストが実装されている

---

## 🎯 推奨アクションプラン

### Phase 1: 即時対応（本日中）
1. TLS検証無効化コードの削除
2. 証明書パスの固定化
3. セキュリティレビューの実施

### Phase 2: リリース前対応（今週中）
1. 既存パターンへの統一
2. 統合テストの実装
3. ペネトレーションテストの実施

### Phase 3: 継続的改善（次スプリント）
1. プロキシ設定の共通化
2. モニタリングの強化
3. ドキュメントの整備

---

## 📝 結論

提案されたlivechat-proxyの実装は、**本番環境への導入は推奨しません**。代わりに、既存の`@fastify/http-proxy`のシンプルな実装パターンを維持し、必要に応じて環境変数での証明書設定を行うことを強く推奨します。

セキュリティは「後から追加」するものではなく、設計段階から組み込むべきものです。シンプルで安全な実装を選択することが、長期的な保守性とセキュリティを確保する最良の方法です。

---

## 📚 参考資料

- [OWASP: Transport Layer Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Security_Cheat_Sheet.html)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)
- [Fastify HTTP Proxy Documentation](https://github.com/fastify/fastify-http-proxy)
- [CWE-295: Improper Certificate Validation](https://cwe.mitre.org/data/definitions/295.html)

---

**レビュー担当者への注記**: このドキュメントは技術的な観点から作成されています。実装前に必ずセキュリティチームとアーキテクチャチームの承認を得てください。