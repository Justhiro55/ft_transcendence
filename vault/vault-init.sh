#!/bin/sh

# Start Vault dev server
echo "Starting Vault in dev mode..."
vault server -dev -dev-root-token-id=root -dev-listen-address=0.0.0.0:8200 &
VAULT_PID=$!
sleep 5

# Set environment variables
export VAULT_ADDR=http://127.0.0.1:8200
export VAULT_TOKEN=root

# Verify Vault is ready
echo "Checking Vault status..."
until vault status > /dev/null 2>&1; do
  echo "Waiting for Vault to start..."
  sleep 1
done
echo "Vault is up and running!"

# Create test secret
echo "Creating test secret..."
vault kv put secret/test hello=world

# Print access information
echo "==========================================="
echo "Vault is ready! Access using:"
echo "- From other containers: http://vault:8200"
echo "- From host: http://localhost:8200"
echo "- Token: root"
echo "==========================================="

# Wait for Vault process
echo "Vault initialized, now running in background..."
wait $VAULT_PID
