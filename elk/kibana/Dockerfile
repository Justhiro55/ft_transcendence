FROM kibana:8.12.2

# Install curl (for HEALTHCHECK)
USER root
RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*
RUN mkdir -p /usr/share/kibana/init
RUN apt-get update && apt-get install -y jq
COPY ./entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh
USER kibana

COPY ./kibana.yml /usr/share/kibana/config/kibana.yml
COPY ./saved_objects/default.ndjson /usr/share/kibana/init/default.ndjson
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
EXPOSE 5601
HEALTHCHECK --interval=30s --timeout=5s CMD curl -f http://localhost:5601 || exit 1
