FROM docker.elastic.co/elasticsearch/elasticsearch:8.12.2

USER root
RUN apt-get update && apt-get install -y curl jq && rm -rf /var/lib/apt/lists/*

COPY elk/elasticsearch/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh

RUN mkdir -p /usr/share/elasticsearch/config/certs
COPY certs/ca.crt /usr/share/elasticsearch/config/certs/ca.crt
COPY elk/elasticsearch/certs/ /usr/share/elasticsearch/config/certs/
RUN chown -R elasticsearch:elasticsearch /usr/share/elasticsearch/config/certs && \
    chmod 644 /usr/share/elasticsearch/config/certs/*.crt && \
    chmod 600 /usr/share/elasticsearch/config/certs/*.key

COPY elk/elasticsearch/config/elasticsearch.yml /usr/share/elasticsearch/config/elasticsearch.yml
RUN chmod 755 /usr/share/elasticsearch/config/elasticsearch.yml && \
    chown elasticsearch:elasticsearch /usr/share/elasticsearch/config/elasticsearch.yml

# Prepare snapshot repository directory with proper ownership/permissions
RUN mkdir -p /usr/share/elasticsearch/snapshots && \
    chown -R elasticsearch:elasticsearch /usr/share/elasticsearch/snapshots && \
    chmod 770 /usr/share/elasticsearch/snapshots

EXPOSE 9200
USER elasticsearch
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]

CMD ["elasticsearch"]
