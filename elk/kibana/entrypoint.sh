#!/usr/bin/env bash
set -xe

until curl -s -u elastic:"${ELASTIC_PASSWORD}" --cacert /usr/share/kibana/config/certs/ca.crt \
  https://elasticsearch:9200/_cluster/health?wait_for_status=yellow | grep -q '"status"'; do
  echo "Waiting for ES"
  sleep 1
done

if [ -f /usr/share/kibana/.env ]; then
  set -a
  . /usr/share/kibana/.env
  set +a
fi

AUX_HEADERS=()
if [ -n "${ELASTIC_TOKEN}" ]; then
  AUX_HEADERS=(-H "Authorization: Bearer ${ELASTIC_TOKEN}")
fi

STATUS=$(curl -s -o /dev/null -w '%{http_code}' \
  --cacert /usr/share/kibana/config/certs/ca.crt \
  "${AUX_HEADERS[@]}" \
  https://elasticsearch:9200/_security/_authenticate)
if [ "$STATUS" != "200" ]; then
  echo "Rotating token"
  curl -s -X DELETE -u elastic:"${ELASTIC_PASSWORD}" --cacert /usr/share/kibana/config/certs/ca.crt \
    "https://elasticsearch:9200/_security/service/elastic/kibana/credential/token/kibanatoken" || true
  NEW_TOKEN=$(curl -s -X POST -u elastic:"${ELASTIC_PASSWORD}" --cacert /usr/share/kibana/config/certs/ca.crt \
    "https://elasticsearch:9200/_security/service/elastic/kibana/credential/token/kibanatoken?pretty" | jq -r .token.value)
  ENV_FILE="/usr/share/kibana/.env"
  mkdir -p "$(dirname "${ENV_FILE}")"
  touch "${ENV_FILE}"
  KEY="ELASTIC_TOKEN"
  VALUE="$NEW_TOKEN"
  if grep -q "^${KEY}=" "$ENV_FILE"; then
    sed "s|^${KEY}=.*|${KEY}=${VALUE}|" "$ENV_FILE" > "${ENV_FILE}.tmp"
    cat "${ENV_FILE}.tmp" > "$ENV_FILE"
    rm -f "${ENV_FILE}.tmp"
  else
    echo "${KEY}=${VALUE}" >> "$ENV_FILE"
  fi
  export ELASTIC_TOKEN="${NEW_TOKEN}"
fi

set -a
. /usr/share/kibana/.env
set +a

echo "Starting Kibana in background"
/usr/share/kibana/bin/kibana &
KIBANA_PID=$!

echo "Waiting for Kibana to be ready"
until curl -s -k https://localhost:5601/api/status | grep -q '"level":"available"'; do
  echo "Still waiting for Kibana..."
  sleep 10
done

echo "Kibana is ready. Importing ndjson if present."
if [ -f "/usr/share/kibana/init/default.ndjson" ]; then
  echo "Importing /usr/share/kibana/init/default.ndjson"
  curl -v -k -u elastic:"${ELASTIC_PASSWORD}" \
    -X POST "https://localhost:5601/api/saved_objects/_import" \
    -H "kbn-xsrf: true" \
    --form "file=@/usr/share/kibana/init/default.ndjson" || true
else
  echo "No ndjson file found to import."
fi

echo "Bringing Kibana to foreground (wait)"
wait $KIBANA_PID
