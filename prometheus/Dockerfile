FROM prom/prometheus:latest

# No need to install curl, it's already in the image
# Just copy the configuration and set healthcheck
COPY ./prometheus.yml /etc/prometheus/prometheus.yml
EXPOSE 9090
HEALTHCHECK --interval=30s --timeout=5s CMD wget -q --spider http://localhost:9090/-/healthy || exit 1
