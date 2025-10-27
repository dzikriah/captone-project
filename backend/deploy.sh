#!/bin/bash

# deploy.sh - Script otomatis untuk deploy backend ke Cloud Run
# Usage: ./deploy.sh

set -e  # Exit jika ada error

echo "🚀 Starting RAG Backend Deployment to Cloud Run..."

# ============================================
# KONFIGURASI - GANTI SESUAI PROJECT KAMU
# ============================================

PROJECT_ID="your-gcp-project-id"
REGION="asia-southeast2"  # Jakarta region
SERVICE_NAME="rag-backend"
IMAGE_NAME="rag-backend"

# Artifact Registry repository
REPOSITORY="rag-backend"
IMAGE_TAG="latest"

# Full image path
IMAGE_PATH="${REGION}-docker.pkg.dev/${PROJECT_ID}/${REPOSITORY}/${IMAGE_NAME}:${IMAGE_TAG}"

# ============================================
# VALIDASI
# ============================================

echo "📋 Validating configuration..."

# Cek apakah gcloud sudah login
if ! gcloud auth list --filter=status:ACTIVE --format="value(account)" | grep -q "@"; then
    echo "❌ Please login first: gcloud auth login"
    exit 1
fi

# Set project
gcloud config set project ${PROJECT_ID}

echo "✅ Using project: ${PROJECT_ID}"
echo "✅ Region: ${REGION}"

# ============================================
# BUILD & PUSH DOCKER IMAGE
# ============================================

echo ""
echo "🔨 Building Docker image..."

# Buat Artifact Registry repository jika belum ada
gcloud artifacts repositories create ${REPOSITORY} \
    --repository-format=docker \
    --location=${REGION} \
    --description="RAG Backend Docker repository" \
    2>/dev/null || echo "Repository already exists"

# Build dan push image menggunakan Cloud Build
# Ini lebih cepat dari build lokal karena dijalankan di cloud
gcloud builds submit \
    --tag ${IMAGE_PATH} \
    --timeout=10m \
    .

echo "✅ Docker image built and pushed: ${IMAGE_PATH}"

# ============================================
# DEPLOY TO CLOUD RUN
# ============================================

echo ""
echo "🚀 Deploying to Cloud Run..."

gcloud run deploy ${SERVICE_NAME} \
    --image ${IMAGE_PATH} \
    --platform managed \
    --region ${REGION} \
    --allow-unauthenticated \
    --port 8080 \
    --memory 512Mi \
    --cpu 1 \
    --min-instances 0 \
    --max-instances 10 \
    --concurrency 80 \
    --timeout 300 \
    --service-account ${SERVICE_NAME}-sa@${PROJECT_ID}.iam.gserviceaccount.com \
    --set-env-vars "NODE_ENV=production,PORT=8080" \
    # Tambahkan env vars lain sesuai kebutuhan:
    # --set-env-vars "GEMINI_API_KEY=your-key" \
    # Atau gunakan secrets:
    # --update-secrets="GEMINI_API_KEY=gemini-api-key:latest"

echo ""
echo "✅ Deployment successful!"

# ============================================
# GET SERVICE URL
# ============================================

SERVICE_URL=$(gcloud run services describe ${SERVICE_NAME} \
    --platform managed \
    --region ${REGION} \
    --format 'value(status.url)')

echo ""
echo "🎉 Backend is now live at:"
echo "   ${SERVICE_URL}"
echo ""
echo "📝 Test endpoints:"
echo "   Health: ${SERVICE_URL}/api/health"
echo "   Chat: ${SERVICE_URL}/api/chat"
echo ""
echo "🔧 Update frontend VITE_API_URL dengan URL di atas"
echo ""
