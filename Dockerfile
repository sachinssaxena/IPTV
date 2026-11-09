# Multi-stage Dockerfile for IPTv Web App
FROM node:22-alpine AS builder

WORKDIR /app

# Copy package descriptors
COPY package*.json ./

# Install dependencies with legacy peer deps for cross-platform packages
RUN npm ci --legacy-peer-deps

# Copy full source
COPY . .

# Export production web bundle
RUN npx expo export --platform web

# Production Nginx runtime
FROM nginx:alpine

# Remove default nginx static assets
RUN rm -rf /usr/share/nginx/html/*

# Copy built dist files
COPY --from=builder /app/dist /usr/share/nginx/html

# Expose HTTP port
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
