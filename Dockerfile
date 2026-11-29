FROM node:22-alpine

WORKDIR /app

# Copy dependency manifests
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source code and assets
COPY . .

# Build production Vite bundle into dist/
RUN npm run build

# Expose server port (Cloud Run defaults to 8080, Render/local uses PORT)
ENV NODE_ENV=production
ENV PORT=8080
EXPOSE 8080

# Start full-stack Node.js server
CMD ["npx", "tsx", "server.ts"]
