# Vault Basic Configuration File
# This file provides minimal settings for basic operation.
# Modify according to your actual environment.

# Storage Settings (file-based)
storage "file" {
  path = "/vault/file"
}

# Listener Settings (API endpoint)
listener "tcp" {
  address     = "0.0.0.0:8200"
  tls_disable = 1
}

# API Address
api_addr = "http://0.0.0.0:8200"

# UI Enabling
ui = true

# Telemetry Settings
telemetry {
  disable_hostname = true
  prometheus_retention_time = "30s"
  disable_hostname = true
}

# Debug Settings
log_level = "info"
