# --- Stage 1: Build ---
FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
COPY prisma ./prisma/
RUN npm ci
# Kita tetap generate di sini agar build (compiler) tidak error
RUN npx prisma generate
COPY . .
RUN npm run build

# --- Stage 2: Production ---
FROM node:22-alpine
WORKDIR /app

# Salin file yang dibutuhkan saja
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/prisma ./prisma/
COPY --from=builder /app/entrypoint.sh ./
COPY --from=builder /app/prisma.config.ts ./

# Install production dependencies
RUN npm ci --omit=dev

# RE-GENERATE Prisma Client di stage final
# Ini memastikan file .prisma/client dibuat sesuai dengan node_modules yang ada sekarang
RUN npx prisma generate

ENV PRISMA_SCHEMA_PATH=/app/prisma/schema.prisma

RUN chmod +x ./entrypoint.sh

ENTRYPOINT ["./entrypoint.sh"]

CMD ["node", "dist/src/main.js"]