FROM logstash:8.12.2

# Install curl (for HEALTHCHECK)
USER root
RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*

# Copy certificates with proper permissions
RUN mkdir -p /usr/share/logstash/certs /usr/share/logstash/pipeline /usr/share/logstash/config
COPY certs/ca.crt /usr/share/logstash/certs/ca.crt
COPY elk/logstash/certs/ /usr/share/logstash/certs/
RUN chown -R logstash:logstash /usr/share/logstash/certs && \
    chmod 644 /usr/share/logstash/certs/*.crt && \
    chmod 600 /usr/share/logstash/certs/*.key
COPY elk/logstash/logstash.conf /usr/share/logstash/pipeline/logstash.conf
COPY elk/logstash/config/logstash.yml /usr/share/logstash/config/logstash.yml
COPY elk/logstash/config/pipelines.yml /usr/share/logstash/config/pipelines.yml
RUN chown -R logstash:logstash /usr/share/logstash/pipeline /usr/share/logstash/config && \
    chmod 644 /usr/share/logstash/pipeline/logstash.conf && \
    chmod 644 /usr/share/logstash/config/*.yml
USER logstash

EXPOSE 5044 9600
HEALTHCHECK --interval=30s --timeout=5s CMD curl -f http://localhost:9600/_node/stats || exit 1
