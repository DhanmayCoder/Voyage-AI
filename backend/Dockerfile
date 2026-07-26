# ── Stage 1: Build ───────────────────────────────────────
FROM node:22-alpine AS builder

WORKDIR /app

# Install dependencies for Prisma (OpenSSL)
RUN apk add --no-cache openssl

# Copy package files and install dependencies
COPY backend/package*.json ./
RUN npm ci

# Copy Prisma schema from project root and generate client
COPY prisma/schema.prisma ./prisma/schema.prisma
RUN npx prisma generate --schema=./prisma/schema.prisma

# Copy backend source code
COPY backend/src ./src
COPY backend/tsconfig.json ./tsconfig.json

# Build TypeScript
RUN npm run build

# ── Stage 2: Production ─────────────────────────────────
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

# Install OpenSSL for Prisma runtime
RUN apk add --no-cache openssl

# Create a non-root user for security
RUN addgroup --system voyageai && adduser --system --ingroup voyageai voyageai

# Copy only production dependencies
COPY backend/package*.json ./
RUN npm ci --omit=dev --ignore-scripts

# Copy Prisma schema + generated client from builder
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

# Copy compiled JS from builder
COPY --from=builder /app/dist ./dist

# Switch to non-root user
USER voyageai

# Expose port
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=15s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5000/api/health || exit 1

# Start the application
CMD ["node", "dist/index.js"]
