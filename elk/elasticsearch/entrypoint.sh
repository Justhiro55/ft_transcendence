#!/usr/bin/env bash
set -euo pipefail

# ---- 設定 ----
ES_URL="${ES_URL:-https://127.0.0.1:9200}"
# 公式のデフォルトCA。自前CAを使うなら差し替え
ES_CA="${ES_CA:-/usr/share/elasticsearch/config/certs/http_ca.crt}"

# curl 共通オプション（elastic パスワード必須）
: "${ELASTIC_PASSWORD:?ELASTIC_PASSWORD must be set}"

cURL_base_opts=(-s --fail --retry 5 --retry-delay 2 --connect-timeout 3 \
  -u "elastic:${ELASTIC_PASSWORD}" --cacert "${ES_CA}" -H 'Content-Type: application/json')

# ---- 初期化ワーカー（バックグラウンド）----
init_worker() {
  # ES の readiness まで待つ（cluster health 推奨）
  until curl -s --cacert "${ES_CA}" -u "elastic:${ELASTIC_PASSWORD}" \
    "${ES_URL}/_cluster/health?wait_for_status=yellow&timeout=60s" | jq -e .status >/dev/null 2>&1; do
    sleep 2
  done

  # 既存 Kibana サービストークン削除（失敗しても続行）
  curl -s -X DELETE --cacert "${ES_CA}" -u "elastic:${ELASTIC_PASSWORD}" \
    "${ES_URL}/_security/service/elastic/kibana/credential/token/kibanatoken" >/dev/null 2>&1 || true

  # ILM ポリシー
  curl "${cURL_base_opts[@]}" -X PUT "${ES_URL}/_ilm/policy/pong-logs-policy" -d @- <<'JSON'
{ "policy": { "phases": {
    "hot":    { "actions": { "rollover": { "max_size": "1gb", "max_age": "1d" } } },
    "delete": { "min_age": "7d", "actions": { "delete": {} } }
}}}
JSON

  # テンプレート
  curl "${cURL_base_opts[@]}" -X PUT "${ES_URL}/_index_template/pong-logs-template" -d @- <<'JSON'
{
  "index_patterns": ["pong-logs-*"],
  "template": {
    "settings": {
      "index.lifecycle.name": "pong-logs-policy",
      "index.lifecycle.rollover_alias": "pong-logs"
    }
  }
}
JSON

  # 初期 write-index
  if ! curl -s -o /dev/null -w "%{http_code}" --cacert "${ES_CA}" \
       -u "elastic:${ELASTIC_PASSWORD}" "${ES_URL}/pong-logs-000001" | grep -q '^200$'; then
    curl "${cURL_base_opts[@]}" -X PUT "${ES_URL}/pong-logs-000001" -d @- <<'JSON'
{ "aliases": { "pong-logs": { "is_write_index": true } } }
JSON
  fi

  # スナップショットリポジトリ（※ CMD か yml で path.repo を設定済みであること）
  curl "${cURL_base_opts[@]}" -X PUT "${ES_URL}/_snapshot/pong-logs-repo" -d @- <<'JSON'
{
  "type": "fs",
  "settings": { "location": "/usr/share/elasticsearch/snapshots", "compress": true }
}
JSON

  # SLM ポリシー（Quartz cron: 秒 分 時 日 月 曜日）
  curl "${cURL_base_opts[@]}" -X PUT "${ES_URL}/_slm/policy/pong-logs-daily" -d @- <<'JSON'
{
  "schedule": "0 30 2 * * ?",
  "name": "<pong-logs-snapshot-{now/d{yyyy.MM.dd}}>",
  "repository": "pong-logs-repo",
  "config": { "indices": ["pong-logs-*"], "include_global_state": false },
  "retention": { "expire_after": "30d", "max_count": 30 }
}
JSON

  # Kibana サービストークン（存在かつ有効でなければ再作成）
  if [ -n "${ELASTIC_TOKEN:-}" ]; then
    if ! curl -s -o /dev/null -w "%{http_code}" --cacert "${ES_CA}" \
         -H "Authorization: Bearer ${ELASTIC_TOKEN}" \
         "${ES_URL}/_security/service/elastic/kibana/credential/token" | grep -q '^200$'; then
      unset ELASTIC_TOKEN
    fi
  fi

  if [ -z "${ELASTIC_TOKEN:-}" ]; then
    SERVICE_TOKEN=$(curl -s --fail --cacert "${ES_CA}" -u "elastic:${ELASTIC_PASSWORD}" \
      -X POST "${ES_URL}/_security/service/elastic/kibana/credential/token/kibanatoken" | jq -r .token.value)
    export ELASTIC_TOKEN="${SERVICE_TOKEN}"
    echo "[init] Created Kibana service token: kibanatoken"
    # ★ 注意：ここで .env に書いても次回起動で自動読込みはされない
    #   必要なら別の仕組みで外部永続化 or 次回もこの処理を走らせて再作成
  fi
}

# バックグラウンドで初期化ワーカー開始
init_worker &

# 公式 ENTRYPOINT に委譲（PID1）
# ここで "$@" は Dockerfile/CMD の引数（上の例だと elasticsearch -E path.repo=...）
exec /usr/local/bin/docker-entrypoint.sh "$@"
