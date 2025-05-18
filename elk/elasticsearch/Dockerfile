FROM elasticsearch:8.12.2

# Install curl for HEALTHCHECK (if not already included)
USER root
RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*
USER elasticsearch

COPY ./elasticsearch.yml /usr/share/elasticsearch/config/elasticsearch.yml
EXPOSE 9200
HEALTHCHECK --interval=30s --timeout=5s CMD curl -f http://localhost:9200 || exit 1
