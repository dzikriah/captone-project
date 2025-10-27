# Firebase Hosting Configuration

## 📋 Overview

File ini menjelaskan konfigurasi Firebase Hosting untuk frontend RAG service.

## 🔧 Konfigurasi File

### `firebase.json`

**Public Directory**: `dist`
- Folder hasil build dari Vite (npm run build)
- Berisi HTML, CSS, JS yang sudah dioptimasi

**Rewrites**:
1. `/api/**` → Cloud Run backend
   - Semua request ke `/api/*` akan diroute ke Cloud Run service
   - Ini memungkinkan frontend dan backend menggunakan domain yang sama (no CORS issues)
   
2. `**` → `/index.html`
   - Semua route lainnya akan serve `index.html`
   - Ini untuk mendukung React Router (client-side routing)

**Headers**:
- Cache Control untuk static assets (images, js, css)
- Security headers (XSS protection, frame options, content type sniffing)

### `.firebaserc`

File ini menyimpan Firebase project ID yang digunakan.

## 🚀 Deployment Process

### 1. Setup Firebase CLI

```bash
npm install -g firebase-tools
firebase login
firebase init hosting
```

### 2. Build Frontend

```bash
cd frontend
npm install
npm run build
```

### 3. Deploy

```bash
firebase deploy --only hosting
```

## 🌐 Domain & SSL

### Default Domain
Firebase otomatis menyediakan domain:
- `your-project-id.web.app`
- `your-project-id.firebaseapp.com`

SSL certificate otomatis diprovision oleh Firebase.

### Custom Domain

1. Buka Firebase Console → Hosting → Add custom domain
2. Tambahkan domain (contoh: `rag.yourdomain.com`)
3. Tambahkan DNS records sesuai instruksi Firebase:
   - Type: `A`
   - Name: `@` atau subdomain
   - Value: IP yang diberikan Firebase
4. Tunggu SSL provisioning (~24 jam maksimal)

## 🔐 Environment Variables

### Local Development
Buat file `.env.local`:

```
VITE_API_URL=http://localhost:8080
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-app.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
```

### Production
Buat file `.env.production`:

```
VITE_API_URL=https://rag-backend-xxxxx.run.app
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-app.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
```

**Note**: Vite akan otomatis gunakan `.env.production` saat `npm run build`

## 🔄 Update Deployment

```bash
# Build ulang
npm run build

# Deploy
firebase deploy --only hosting
```

## 🎯 Rollback

Firebase menyimpan history deployment:

```bash
# List versions
firebase hosting:releases:list

# Rollback ke versi sebelumnya
firebase hosting:rollback
```

## 📊 Monitoring

Akses Firebase Console untuk melihat:
- Request metrics
- Bandwidth usage
- Error rates
- Geographic distribution

## ⚠️ Troubleshooting

### Build Error
```bash
# Clear cache
rm -rf dist node_modules
npm install
npm run build
```

### API Not Working
- Cek `VITE_API_URL` di `.env.production`
- Pastikan Cloud Run service sudah deploy
- Cek CORS settings di backend

### Deployment Failed
```bash
# Logout dan login ulang
firebase logout
firebase login

# Deploy dengan debug
firebase deploy --only hosting --debug
```
