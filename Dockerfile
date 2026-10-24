# ==========================================
# STAGE 1: Install All Dependencies & Prisma
# ==========================================
FROM node:20-alpine AS deps
RUN apk add --no-cache openssl
WORKDIR /app

# Copy package descriptors and prisma schema
COPY package*.json ./
COPY prisma ./prisma/

# Install dev and production dependencies without blocking on postinstall scripts
RUN npm ci --ignore-scripts

# Generate Prisma Client (downloads engine with retry logic)
RUN npx prisma generate

# ==========================================
# STAGE 2: Build Application
# ==========================================
FROM node:20-alpine AS builder
RUN apk add --no-cache openssl
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/package*.json ./
COPY --from=deps /app/prisma ./prisma
COPY . .

# Compile TypeScript / NestJS app to /app/dist
RUN npm run build

# ==========================================
# STAGE 3: Production Dependencies Only
# ==========================================
FROM node:20-alpine AS prod-deps
RUN apk add --no-cache openssl
WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma/

# Install only production dependencies
RUN npm ci --only=production --ignore-scripts

# Re-generate Prisma Client binaries for production runtime
RUN npx prisma generate

# ==========================================
# STAGE 4: Final Production Runner
# ==========================================
FROM node:20-alpine AS runner
RUN apk add --no-cache openssl
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# Create non-root system group and user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nestjs

# Copy entrypoint script and make executable
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

# Copy compiled code, production dependencies, and prisma artifacts
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/package*.json ./

# Assign non-root permissions
RUN chown -R nestjs:nodejs /app

USER nestjs

EXPOSE 3000

ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["node", "dist/main"]
