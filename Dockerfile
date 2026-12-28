FROM node:24-bookworm-slim
WORKDIR /app/backend
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg ca-certificates && rm -rf /var/lib/apt/lists/*
COPY backend/package*.json ./
RUN --mount=type=secret,id=ca if [ -f /run/secrets/ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/ca; fi; npm ci --no-audit
COPY frontend ../frontend
COPY database ../database
COPY backend .
RUN npm run build && npm prune --omit=dev --offline --no-audit && mkdir -p audio && chown node audio
ARG AI=false
RUN if [ "$AI" = true ]; then apt-get update && apt-get install -y python3-venv && python3 -m venv /opt/stt && /opt/stt/bin/pip install --no-cache-dir faster-whisper==1.2.1 av==16.0.1; fi
ENV PYTHON=/opt/stt/bin/python
USER node
EXPOSE 5000
CMD ["sh","-c","node init.js && exec node server.js"]
