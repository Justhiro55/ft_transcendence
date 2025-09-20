#!/usr/bin/env bash
set -euo pipefail

# ---- Configuration ----
ES_URL="${ES_URL:-https://127.0.0.1:9200}"
# Official default CA. Replace if using custom CA
ES_CA="${ES_CA:-/usr/share/elasticsearch/config/certs/http_ca.crt}"

# curl common options (elastic password required)
: "${ELASTIC_PASSWORD:?ELASTIC_PASSWORD must be set}"

cURL_base_opts=(-s --fail --retry 5 --retry-delay 2 --connect-timeout 3 \
  -u "elastic:${ELASTIC_PASSWORD}" --cacert "${ES_CA}" -H 'Content-Type: application/json')

# ---- Initialization worker (background) ----
init_worker() {
  # Wait for ES readiness (cluster health recommended)
  until curl -s --cacert "${ES_CA}" -u "elastic:${ELASTIC_PASSWORD}" \
    "${ES_URL}/_cluster/health?wait_for_status=yellow&timeout=60s" | jq -e .status >/dev/null 2>&1; do
    sleep 2
  done

  # Remove existing Kibana service token (continue even if fails)
  curl -s -X DELETE --cacert "${ES_CA}" -u "elastic:${ELASTIC_PASSWORD}" \
    "${ES_URL}/_security/service/elastic/kibana/credential/token/kibanatoken" >/dev/null 2>&1 || true

  # ILM policy
  curl "${cURL_base_opts[@]}" -X PUT "${ES_URL}/_ilm/policy/pong-logs-policy" -d @- <<'JSON'
{ "policy": { "phases": {
    "hot":    { "actions": { "rollover": { "max_size": "1gb", "max_age": "1d" } } },
    "delete": { "min_age": "7d", "actions": { "delete": {} } }
}}}
JSON

  # Index template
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

  # Initial write-index
  if ! curl -s -o /dev/null -w "%{http_code}" --cacert "${ES_CA}" \
       -u "elastic:${ELASTIC_PASSWORD}" "${ES_URL}/pong-logs-000001" | grep -q '^200$'; then
    curl "${cURL_base_opts[@]}" -X PUT "${ES_URL}/pong-logs-000001" -d @- <<'JSON'
{ "aliases": { "pong-logs": { "is_write_index": true } } }
JSON
  fi

  # Snapshot repository (path.repo must be configured in CMD or yml)
  curl "${cURL_base_opts[@]}" -X PUT "${ES_URL}/_snapshot/pong-logs-repo" -d @- <<'JSON'
{
  "type": "fs",
  "settings": { "location": "/usr/share/elasticsearch/snapshots", "compress": true }
}
JSON

  # SLM policy (Quartz cron: second minute hour day month day-of-week)
  curl "${cURL_base_opts[@]}" -X PUT "${ES_URL}/_slm/policy/pong-logs-daily" -d @- <<'JSON'
{
  "schedule": "0 30 2 * * ?",
  "name": "<pong-logs-snapshot-{now/d{yyyy.MM.dd}}>",
  "repository": "pong-logs-repo",
  "config": { "indices": ["pong-logs-*"], "include_global_state": false },
  "retention": { "expire_after": "30d", "max_count": 30 }
}
JSON

  # Kibana service token (recreate if not exists or invalid)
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
    # Note: Writing to .env here won't auto-load on next startup
    #   Use external persistence mechanism or run this process again to recreate if needed
  fi
}

# Start initialization worker in background
init_worker &

# Delegate to official ENTRYPOINT (PID1)
# Here "$@" are Dockerfile/CMD arguments (e.g., elasticsearch -E path.repo=...)
exec /usr/local/bin/docker-entrypoint.sh "$@"
