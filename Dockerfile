FROM node:24-bookworm-slim
WORKDIR /app/backend
ARG AI=false
RUN --mount=type=bind,target=/src --mount=type=secret,id=ca set -eu; \
    if [ -f /run/secrets/ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/ca; fi; \
    cp -R /src/backend /src/frontend /src/database /app/; \
    npm ci --no-audit; \
    npm run build; \
    npm prune --omit=dev --offline --no-audit; \
    chmod -R a+rX /app; mkdir -p audio; chown node audio; \
    apt-get update; apt-get install -y --no-install-recommends ffmpeg ca-certificates; \
    if [ "$AI" = true ]; then \
      apt-get install -y python3-venv; python3 -m venv /opt/stt; \
      /opt/stt/bin/pip install --no-cache-dir faster-whisper==1.2.1 av==16.0.1; \
    fi; \
    rm -rf /var/lib/apt/lists/* /root/.npm
ENV PYTHON=/opt/stt/bin/python
USER node
EXPOSE 5000
CMD ["sh","-c","node init.js && exec node server.js"]
