#!/bin/sh
set -e

mkdir -p "$HERMES_STATE_DIR" "$HERMES_CONFIG_DIR"

if [ -f /data/.hermes/config/mcp_servers.yaml.template ]; then
  envsubst < /data/.hermes/config/mcp_servers.yaml.template > "$HERMES_CONFIG_DIR/mcp_servers.yaml"
fi

if [ -f /data/.hermes/config/config.yaml.template ]; then
  envsubst < /data/.hermes/config/config.yaml.template > "$HERMES_CONFIG_DIR/config.yaml"
fi

PORT="${HERMES_GATEWAY_PORT:-8787}"
echo "[hermes] starting gateway on :${PORT}"
exec hermes gateway start --host 0.0.0.0 --port "$PORT"
