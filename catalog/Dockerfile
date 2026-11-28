FROM node:22-alpine
WORKDIR /app
COPY catalog/package*.json ./
RUN npm ci --omit=dev
COPY catalog/server.mjs .
COPY frontend/public/specimens/catalog.json ./catalog.json
ENV PORT=4000 CATALOG_PATH=/app/catalog.json
EXPOSE 4000
CMD ["node", "server.mjs"]
