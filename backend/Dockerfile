# ===========================================
# Backend Dockerfile
# ===========================================
# Multi-stage build for Node.js Express app

# Build stage
FROM node:18-alpine AS builder

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install --omit=dev

# Production stage
FROM node:18-alpine AS production

# Set working directory
WORKDIR /app

# Copy built dependencies from builder
COPY --from=builder /app/node_modules ./node_modules

# Copy package files from root (build context is root directory)
COPY package.json package-lock.json ./

# Copy server.js from root context
COPY server.js ./

# Copy backend application code (preserve directory structure)
COPY backend/ backend/

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001

# Change ownership
RUN chown -R nodejs:nodejs /app
USER nodejs

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node healthcheck.js

# Start the application
ENTRYPOINT ["node", "server.js"]