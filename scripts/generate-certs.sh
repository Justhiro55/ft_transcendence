#!/bin/bash

set -e

CERT_DIR="certs"
CONFIG_FILE="$CERT_DIR/server.conf"
CERT_FILE="$CERT_DIR/server.crt"
KEY_FILE="$CERT_DIR/server.key"
CA_CERT_FILE="$CERT_DIR/ca.crt"
CA_KEY_FILE="$CERT_DIR/ca.key"

if [ -f ".env" ]; then
    echo "Loading environment variables from .env file..."
    set -a
    source .env
    set +a
fi

if [ -z "$CERT_IP" ]; then
    echo "Warning: CERT_IP is not set in .env file or environment"
    echo "Generating SSL certificates without custom IP address"
    CERT_IP=""
else
    echo "Generating SSL certificates with IP: $CERT_IP"
fi

if [ ! -d "$CERT_DIR" ]; then
    echo "Creating certs directory..."
    mkdir -p "$CERT_DIR"
fi

echo "Generating CA certificate..."
openssl genrsa -out "$CA_KEY_FILE" 4096
openssl req -new -x509 -days 365 -key "$CA_KEY_FILE" -out "$CA_CERT_FILE" -subj "/C=JP/ST=Tokyo/L=Tokyo/O=ft_transcendence/OU=Development/CN=ft_transcendence-CA"

echo "Creating ELK certificates directories..."
mkdir -p elk/elasticsearch/certs
mkdir -p elk/kibana/certs
mkdir -p elk/logstash/certs

echo "Generating ELK service certificates..."

# Elasticsearch certificate
openssl genrsa -out elk/elasticsearch/certs/elasticsearch.key 2048

# Copy Elasticsearch certificate config template
cp scripts/elasticsearch.conf.template elk/elasticsearch/certs/elasticsearch.conf

openssl req -new -key elk/elasticsearch/certs/elasticsearch.key -out elk/elasticsearch/certs/elasticsearch.csr -config elk/elasticsearch/certs/elasticsearch.conf
openssl x509 -req -in elk/elasticsearch/certs/elasticsearch.csr -CA "$CA_CERT_FILE" -CAkey "$CA_KEY_FILE" -out elk/elasticsearch/certs/elasticsearch.crt -days 365 -CAcreateserial -extensions v3_req -extfile elk/elasticsearch/certs/elasticsearch.conf

# Kibana certificate
openssl genrsa -out elk/kibana/certs/kibana.key 2048

# Copy Kibana certificate config template
cp scripts/kibana.conf.template elk/kibana/certs/kibana.conf

openssl req -new -key elk/kibana/certs/kibana.key -out elk/kibana/certs/kibana.csr -config elk/kibana/certs/kibana.conf
openssl x509 -req -in elk/kibana/certs/kibana.csr -CA "$CA_CERT_FILE" -CAkey "$CA_KEY_FILE" -out elk/kibana/certs/kibana.crt -days 365 -CAcreateserial -extensions v3_req -extfile elk/kibana/certs/kibana.conf

# Logstash certificate
openssl genrsa -out elk/logstash/certs/logstash.key 2048

# Copy Logstash certificate config template
cp scripts/logstash.conf.template elk/logstash/certs/logstash.conf

openssl req -new -key elk/logstash/certs/logstash.key -out elk/logstash/certs/logstash.csr -config elk/logstash/certs/logstash.conf
openssl x509 -req -in elk/logstash/certs/logstash.csr -CA "$CA_CERT_FILE" -CAkey "$CA_KEY_FILE" -out elk/logstash/certs/logstash.crt -days 365 -CAcreateserial -extensions v3_req -extfile elk/logstash/certs/logstash.conf

echo "Cleaning up ELK CSR and config files..."
rm elk/elasticsearch/certs/elasticsearch.csr
rm elk/elasticsearch/certs/elasticsearch.conf
rm elk/kibana/certs/kibana.csr
rm elk/kibana/certs/kibana.conf
rm elk/logstash/certs/logstash.csr
rm elk/logstash/certs/logstash.conf

if [ -n "$CERT_IP" ]; then
    echo "Creating server.conf with CERT_IP: $CERT_IP"
else
    echo "Creating server.conf without custom IP"
fi

# Copy server.conf template
cp scripts/server.conf.template "$CONFIG_FILE"

if [ -n "$CERT_IP" ]; then
    echo "IP.3 = $CERT_IP" >> "$CONFIG_FILE"
fi

echo "Generating private key..."
openssl genrsa -out "$KEY_FILE" 2048

echo "Generating certificate signing request..."
openssl req -new -key "$KEY_FILE" -out "$CERT_DIR/server.csr" -config "$CONFIG_FILE"

echo "Generating server certificate signed by CA..."
openssl x509 -req -in "$CERT_DIR/server.csr" -CA "$CA_CERT_FILE" -CAkey "$CA_KEY_FILE" -out "$CERT_FILE" -days 365 -extensions v3_req -extfile "$CONFIG_FILE" -CAcreateserial

echo "Cleaning up CSR file..."
rm "$CERT_DIR/server.csr"
rm -f "$CERT_DIR/ca.srl"

echo "Generating JWT RSA keys..."
openssl genrsa -out "$CERT_DIR/jwt_private.pem" 2048
openssl rsa -in "$CERT_DIR/jwt_private.pem" -pubout -out "$CERT_DIR/jwt_public.pem"

echo "Generating JWT ephemeral session keys..."
openssl genrsa -out "$CERT_DIR/jwt_ephemeral_session_private.pem" 2048
openssl rsa -in "$CERT_DIR/jwt_ephemeral_session_private.pem" -pubout -out "$CERT_DIR/jwt_ephemeral_session_public.pem"

echo "Certificate generation completed!"
echo ""
echo "=== Main Certificates ==="
echo "CA Certificate file: $CA_CERT_FILE"
echo "CA Private key file: $CA_KEY_FILE"
echo "Server Certificate file: $CERT_FILE"
echo "Server Private key file: $KEY_FILE"
echo "Config file: $CONFIG_FILE"
echo ""
echo "=== JWT Keys ==="
echo "JWT Private key: $CERT_DIR/jwt_private.pem"
echo "JWT Public key: $CERT_DIR/jwt_public.pem"
echo "JWT Ephemeral Session Private key: $CERT_DIR/jwt_ephemeral_session_private.pem"
echo "JWT Ephemeral Session Public key: $CERT_DIR/jwt_ephemeral_session_public.pem"
echo ""
echo "=== ELK Stack Certificates ==="
echo "Elasticsearch: elk/elasticsearch/certs/elasticsearch.{crt,key}"
echo "Kibana: elk/kibana/certs/kibana.{crt,key}"
echo "Logstash: elk/logstash/certs/logstash.{crt,key}"
echo "CA cert available at: $CA_CERT_FILE"

echo ""
echo "Certificate details:"
openssl x509 -in "$CERT_FILE" -text -noout | grep -A 10 "Subject Alternative Name"
