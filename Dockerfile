FROM node:18-alpine

WORKDIR /app
ENV NODE_ENV=production

# Install production dependencies for the backend
COPY backend/package*.json ./backend/
RUN apk add --no-cache libc6-compat \
  && cd backend \
  && npm ci --only=production

# Copy application source
COPY . .

WORKDIR /app/backend
EXPOSE 5000

CMD ["node", "server.js"]
