# Berin B20 Agent — Hermes runtime
FROM python:3.12-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    curl git build-essential gettext-base \
    && rm -rf /var/lib/apt/lists/*

RUN pip install --no-cache-dir hermes-agent

RUN useradd -m -s /bin/bash hermes
USER hermes
WORKDIR /home/hermes

ENV HERMES_STATE_DIR=/data/.hermes
ENV HERMES_CONFIG_DIR=/data/.hermes/config

COPY --chown=hermes:hermes agent/hermes/config/ /data/.hermes/config/
COPY --chown=hermes:hermes agent/hermes/entrypoint.sh /entrypoint.sh

USER root
RUN chmod +x /entrypoint.sh
USER hermes

EXPOSE 8787
VOLUME ["/data"]

HEALTHCHECK --interval=30s --timeout=10s --retries=3 \
  CMD curl -f http://127.0.0.1:${HERMES_GATEWAY_PORT:-8787}/ || exit 1

ENTRYPOINT ["/entrypoint.sh"]
