#!/usr/bin/env bash
set -e

ES_URL="https://127.0.0.1:9200"
ES_CA="/usr/share/elasticsearch/config/certs/ca.crt"

wait_for_es() {
  until curl -s -u elastic:"${ELASTIC_PASSWORD}" --cacert "${ES_CA}" "${ES_URL}" > /dev/null; do
    sleep 1
  done
}

/usr/local/bin/docker-entrypoint.sh elasticsearch &
ES_PID=$!

wait_for_es

curl -s -X DELETE \
  -u elastic:"${ELASTIC_PASSWORD}" --cacert "${ES_CA}" \
  "${ES_URL}/_security/service/elastic/kibana/credential/token/kibanatoken" || true

# Configure ILM policy, index template, and the initial write alias for pong-logs
cURL_base_opts=(-s -u elastic:"${ELASTIC_PASSWORD}" --cacert "${ES_CA}")

curl "${cURL_base_opts[@]}" -X PUT \
  "${ES_URL}/_ilm/policy/pong-logs-policy" \
  -H 'Content-Type: application/json' \
  -d '{
    "policy": {
      "phases": {
        "hot": {
          "actions": {
            "rollover": {
              "max_size": "1gb",
              "max_age": "1d"
            }
          }
        },
        "delete": {
          "min_age": "7d",
          "actions": { "delete": {} }
        }
      }
    }
  }'

curl "${cURL_base_opts[@]}" -X PUT \
  "${ES_URL}/_index_template/pong-logs-template" \
  -H 'Content-Type: application/json' \
  -d '{
    "index_patterns": ["pong-logs-*"],
    "template": {
      "settings": {
        "index.lifecycle.name": "pong-logs-policy",
        "index.lifecycle.rollover_alias": "pong-logs"
      }
    }
  }'

INDEX_STATUS=$(curl -s -o /dev/null -w "%{http_code}" -u elastic:"${ELASTIC_PASSWORD}" --cacert "${ES_CA}" "${ES_URL}/pong-logs-000001")
if [ "${INDEX_STATUS}" = "404" ]; then
  curl "${cURL_base_opts[@]}" -X PUT \
    "${ES_URL}/pong-logs-000001" \
    -H 'Content-Type: application/json' \
    -d '{
      "aliases": {
        "pong-logs": { "is_write_index": true }
      }
    }'
fi

# Ensure snapshot repository and policy exist for log archiving
SNAPSHOT_DIR="/usr/share/elasticsearch/snapshots"
mkdir -p "${SNAPSHOT_DIR}"

curl "${cURL_base_opts[@]}" -X PUT \
  "${ES_URL}/_snapshot/pong-logs-repo" \
  -H 'Content-Type: application/json' \
  -d '{
    "type": "fs",
    "settings": {
      "location": "/usr/share/elasticsearch/snapshots",
      "compress": true
    }
  }'

curl "${cURL_base_opts[@]}" -X PUT \
  "${ES_URL}/_slm/policy/pong-logs-daily" \
  -H 'Content-Type: application/json' \
  -d '{
    "schedule": "0 30 2 * * ?",
    "name": "<pong-logs-snapshot-{now/d{yyyy.MM.dd}}>",
    "repository": "pong-logs-repo",
    "config": {
      "indices": ["pong-logs-*"],
      "include_global_state": false
    },
    "retention": {
      "expire_after": "30d",
      "max_count": 30
    }
  }'

ENV_FILE="/usr/share/elasticsearch/.env"

TOKEN_VALID=false
if [ -n "$ELASTIC_TOKEN" ]; then
  RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer $ELASTIC_TOKEN" --cacert "${ES_CA}" "${ES_URL}/_security/service/elastic/kibana/credential/token")
  if [ "$RESPONSE" = "200" ]; then
    TOKEN_VALID=true
  fi
fi

if [ "$TOKEN_VALID" = false ]; then
  SERVICE_TOKEN=$(curl "${cURL_base_opts[@]}" -X POST \
    "${ES_URL}/_security/service/elastic/kibana/credential/token/kibanatoken?pretty" \
    | jq -r .token.value)
  export ELASTIC_TOKEN="${SERVICE_TOKEN}"

  if [ -f "$ENV_FILE" ]; then
    grep -v '^ELASTIC_TOKEN=' "$ENV_FILE" > "${ENV_FILE}.tmp" || true
    cat "${ENV_FILE}.tmp" > "$ENV_FILE"
    rm -f "${ENV_FILE}.tmp"
  fi
  echo "ELASTIC_TOKEN=${SERVICE_TOKEN}" >> "$ENV_FILE"
fi

wait "$ES_PID"
