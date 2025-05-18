FROM logstash:8.12.2

# Install curl (for HEALTHCHECK)
USER root
RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*
USER logstash

COPY ./logstash.conf /usr/share/logstash/pipeline/logstash.conf
EXPOSE 5044 9600
HEALTHCHECK --interval=30s --timeout=5s CMD curl -f http://localhost:9600/_node/stats || exit 1
