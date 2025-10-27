#!/bin/bash

# deploy_frontend.sh - Script otomatis untuk deploy frontend ke Firebase Hosting
# Usage: ./deploy_frontend.sh

set -e  # Exit jika ada error

echo "🚀 Starting RAG Frontend Deployment to Firebase Hosting..."

# ============================================
# KONFIGURASI
# ============================================

FIREBASE_PROJECT="your-firebase-project-id"

# ============================================
# VALIDASI
# ============================================

echo "📋 Validating configuration..."

# Cek apakah Firebase CLI sudah terinstall
if ! command -v firebase &> /dev/null; then
    echo "❌ Firebase CLI not found. Installing..."
    npm install -g firebase-tools
fi

# Cek apakah sudah login
if ! firebase projects:list &> /dev/null; then
    echo "❌ Please login first: firebase login"
    exit 1
fi

echo "✅ Firebase CLI ready"

# Set project
firebase use ${FIREBASE_PROJECT}

echo "✅ Using Firebase project: ${FIREBASE_PROJECT}"

# ============================================
# CHECK ENVIRONMENT VARIABLES
# ============================================

echo ""
echo "🔍 Checking environment variables..."

if [ ! -f ".env.production" ]; then
    echo "⚠️  Warning: .env.production not found!"
    echo "   Create .env.production with:"
    echo "   VITE_API_URL=https://your-backend-url.run.app"
    echo "   VITE_FIREBASE_API_KEY=your-api-key"
    echo "   VITE_FIREBASE_AUTH_DOMAIN=your-app.firebaseapp.com"
    echo ""
    read -p "Continue anyway? (y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
else
    echo "✅ .env.production found"
fi

# ============================================
# INSTALL DEPENDENCIES
# ============================================

echo ""
echo "📦 Installing dependencies..."

npm install

echo "✅ Dependencies installed"

# ============================================
# BUILD FRONTEND
# ============================================

echo ""
echo "🔨 Building frontend for production..."

# Build dengan Vite
npm run build

if [ ! -d "dist" ]; then
    echo "❌ Build failed! dist folder not found"
    exit 1
fi

echo "✅ Frontend built successfully"

# ============================================
# DEPLOY TO FIREBASE HOSTING
# ============================================

echo ""
echo "🚀 Deploying to Firebase Hosting..."

firebase deploy --only hosting

echo ""
echo "✅ Deployment successful!"

# ============================================
# GET HOSTING URL
# ============================================

HOSTING_URL="https://${FIREBASE_PROJECT}.web.app"

echo ""
echo "🎉 Frontend is now live at:"
echo "   ${HOSTING_URL}"
echo ""
echo "📝 Additional URLs:"
echo "   Alternative: https://${FIREBASE_PROJECT}.firebaseapp.com"
echo ""
echo "🔧 Next steps:"
echo "   1. Test di browser: ${HOSTING_URL}"
echo "   2. Cek API connection ke backend"
echo "   3. Setup custom domain (optional)"
echo ""
