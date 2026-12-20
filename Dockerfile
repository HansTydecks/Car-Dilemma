FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN --mount=type=secret,id=ca if [ -f /run/secrets/ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/ca; fi; npm ci --no-audit --no-fund
COPY . .
RUN npm run build && chmod -R a+rX /app && mkdir /data && chown node /data
USER node
ENV DB_FILE=/data/taxi.sqlite PORT=3000
VOLUME ["/data"]
EXPOSE 3000
CMD ["node", "server.ts"]
