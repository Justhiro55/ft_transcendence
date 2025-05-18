FROM grafana/grafana:11.0.0

# Install curl (for HEALTHCHECK)
USER root
RUN apk add --no-cache curl
USER grafana

COPY ./grafana.ini /etc/grafana/grafana.ini
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s CMD wget -q --spider http://localhost:3000/api/health || exit 1
