FROM owasp/modsecurity-crs:nginx

USER root
RUN apt-get update || true && \
    (apt-get install -y curl || apk add --no-cache curl || true) && \
    rm -rf /var/lib/apt/lists/* || true

# Copy configuration files to appropriate locations in new CRS image
COPY ./modsecurity.conf /etc/modsecurity.d/modsecurity.conf
COPY ./custom_rules.conf /etc/modsecurity.d/custom_rules.conf

# Copy custom template files to override defaults
COPY ./templates/includes/location_common.conf.template /etc/nginx/templates/includes/location_common.conf.template

# Update custom rules path in modsecurity.conf
RUN sed -i 's|Include /etc/modsecurity/custom_rules.conf|Include /etc/modsecurity.d/custom_rules.conf|g' /etc/modsecurity.d/modsecurity.conf

EXPOSE 80 443

HEALTHCHECK --interval=30s --timeout=5s CMD curl -f http://localhost || exit 1
