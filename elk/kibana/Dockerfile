FROM kibana:8.12.2

# Install curl (for HEALTHCHECK)
USER root
RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*
USER kibana

COPY ./kibana.yml /usr/share/kibana/config/kibana.yml
EXPOSE 5601
HEALTHCHECK --interval=30s --timeout=5s CMD curl -f http://localhost:5601 || exit 1
