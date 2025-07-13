#!/usr/bin/env bash
set -e

/usr/local/bin/docker-entrypoint.sh elasticsearch &

until curl -s -u elastic:"${ELASTIC_PASSWORD}" -k https://localhost:9200 > /dev/null; do
  sleep 1
done

curl -s -X DELETE \
  -u elastic:"${ELASTIC_PASSWORD}" -k \
  "https://localhost:9200/_security/service/elastic/kibana/credential/token/kibanatoken" || true

# Add ILM policy, index template, and initial rollover index for pong-logs
until curl -s -u elastic:"${ELASTIC_PASSWORD}" -k https://localhost:9200 > /dev/null; do
  sleep 1
done

curl -s -X PUT -u elastic:"${ELASTIC_PASSWORD}" -k \
  https://localhost:9200/_ilm/policy/pong-logs-policy \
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

curl -s -X PUT -u elastic:"${ELASTIC_PASSWORD}" -k \
  https://localhost:9200/_index_template/pong-logs-template \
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

curl -s -X PUT -u elastic:"${ELASTIC_PASSWORD}" -k \
  https://localhost:9200/pong-logs-000001 \
  -H 'Content-Type: application/json' \
  -d '{
    "aliases": {
      "pong-logs": { "is_write_index": true }
    }
  }'

ENV_FILE="/usr/share/elasticsearch/.env"

TOKEN_VALID=false
if [ -n "$ELASTIC_TOKEN" ]; then
  RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer $ELASTIC_TOKEN" -k https://localhost:9200/_security/service/elastic/kibana/credential/token)
  if [ "$RESPONSE" = "200" ]; then
    TOKEN_VALID=true
  fi
fi

if [ "$TOKEN_VALID" = false ]; then
  SERVICE_TOKEN=$(curl -s -X POST \
    -u elastic:"${ELASTIC_PASSWORD}" -k \
    "https://localhost:9200/_security/service/elastic/kibana/credential/token/kibanatoken?pretty" \
    | jq -r .token.value)
  export ELASTIC_TOKEN="${SERVICE_TOKEN}"

  if [ -f "$ENV_FILE" ]; then
    grep -v '^ELASTIC_TOKEN=' "$ENV_FILE" > "${ENV_FILE}.tmp" || true
    cat "${ENV_FILE}.tmp" > "$ENV_FILE"
    rm -f "${ENV_FILE}.tmp"
  fi
  echo "ELASTIC_TOKEN=${SERVICE_TOKEN}" >> "$ENV_FILE"
fi

wait -n
!/usr/bin/env bash
