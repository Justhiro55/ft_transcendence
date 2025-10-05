FROM kibana:8.12.2

# Install curl (for HEALTHCHECK)
USER root
RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*
RUN mkdir -p /usr/share/kibana/init
RUN apt-get update && apt-get install -y jq
COPY elk/kibana/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh

# Copy certificates with proper permissions
RUN mkdir -p /usr/share/kibana/config/certs
COPY certs/ca.crt /usr/share/kibana/config/certs/ca.crt
COPY elk/kibana/certs/ /usr/share/kibana/config/certs/
RUN chown -R kibana:kibana /usr/share/kibana/config/certs && \
    chmod 644 /usr/share/kibana/config/certs/*.crt && \
    chmod 600 /usr/share/kibana/config/certs/*.key

USER kibana

COPY elk/kibana/kibana.yml /usr/share/kibana/config/kibana.yml
COPY elk/kibana/saved_objects/default.ndjson /usr/share/kibana/init/default.ndjson
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
EXPOSE 5601
HEALTHCHECK --interval=30s --timeout=5s CMD curl -f http://localhost:5601 || exit 1