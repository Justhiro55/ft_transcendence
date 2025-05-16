#!/bin/bash
# Vault Initialization and Unsealing Script
# Use only for development and testing environments.
# For production environments, take care with secure key management.

set -e

# Check Vault status
echo "Checking Vault status..."
VAULT_STATUS=$(vault status -format=json 2>/dev/null || echo '{"initialized": false, "sealed": true}')
INITIALIZED=$(echo $VAULT_STATUS | jq -r '.initialized')
SEALED=$(echo $VAULT_STATUS | jq -r '.sealed')

# If initialization is needed
if [ "$INITIALIZED" == "false" ]; then
  echo "Initializing Vault..."

  # Execute initialization and save keys/token
  INIT_RESPONSE=$(vault operator init -key-shares=1 -key-threshold=1 -format=json)

  # Save initialization result
  echo "$INIT_RESPONSE" > /vault/data/init-keys.json

  # Extract unseal key and root token
  UNSEAL_KEY=$(echo "$INIT_RESPONSE" | jq -r '.unseal_keys_b64[0]')
  ROOT_TOKEN=$(echo "$INIT_RESPONSE" | jq -r '.root_token')

  echo "Vault has been initialized."
  echo "Note: For development only. Keys stored in /vault/data/init-keys.json."
else
  echo "Vault is already initialized."

  # Load keys from existing key file
  if [ -f /vault/data/init-keys.json ]; then
    UNSEAL_KEY=$(jq -r '.unseal_keys_b64[0]' /vault/data/init-keys.json)
    ROOT_TOKEN=$(jq -r '.root_token' /vault/data/init-keys.json)
  else
    echo "Warning: Key file not found. You'll need to unseal Vault manually."
    exit 1
  fi
fi

# If unsealing is needed
if [ "$SEALED" == "true" ]; then
  echo "Unsealing Vault..."
  vault operator unseal "$UNSEAL_KEY"
  echo "Vault has been unsealed."
else
  echo "Vault is already unsealed."
fi

# Set root token
export VAULT_TOKEN="$ROOT_TOKEN"

echo "Vault initialization and unsealing complete."
echo "Vault UI: http://localhost:8200"
