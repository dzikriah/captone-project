# Dockerfile untuk Backend RAG Service
# Base image: Node.js 20 Alpine (lightweight, cocok untuk production)

FROM node:20-alpine

# Set working directory di dalam container
WORKDIR /app

# Copy package files dulu untuk leverage Docker cache
# Jika dependencies tidak berubah, layer ini akan di-cache
COPY package*.json ./

# Install dependencies production only
RUN npm ci --only=production

# Copy semua source code backend
COPY . .

# Expose port 8080 (default Cloud Run)
# Cloud Run akan otomatis route traffic ke port ini
EXPOSE 8080

# Set environment ke production
ENV NODE_ENV=production

# Health check untuk memastikan container ready
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:8080/api/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start aplikasi
# Gunakan npm start yang sudah didefinisikan di package.json
CMD ["npm", "start"]
