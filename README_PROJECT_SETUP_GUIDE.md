# 📖 Korea-Japan RAG Web Service - Complete Setup Guide

**KADA Digital Academy Project**  
*Panduan lengkap untuk setup project RAG (Retrieval-Augmented Generation) berbasis Vertex AI*

---

## 📑 Table of Contents

1. [Google Cloud Platform Setup](#bagian-1-google-cloud-platform-setup)
   - [1.1 Membuat GCP Project](#11-membuat-gcp-project)
   - [1.2 Mengaktifkan APIs](#12-mengaktifkan-apis-yang-diperlukan)
   - [1.3 Membuat API Keys](#13-membuat-api-keys)
   - [1.4 Service Account Setup](#14-service-account-setup-penting)
   - [1.5 Firestore Database Setup](#15-firestore-database-setup)
   - [1.6 Cloud Storage Bucket Setup](#16-cloud-storage-bucket-setup)
   - [1.7 Document AI Processor Setup](#17-document-ai-processor-setup)
   - [1.8 Vertex AI Matching Engine](#18-vertex-ai-matching-engine-opsional)

2. [Document Ingestion untuk Knowledge Base](#bagian-2-document-ingestion-untuk-knowledge-base)
   - [2.1 Persiapan Dokumen](#21-persiapan-dokumen)
   - [2.2 Upload Dokumen ke GCS](#22-upload-dokumen-ke-gcs)
   - [2.3 Menjalankan Ingestion Script](#23-menjalankan-ingestion-script)
   - [2.4 Verify Ingestion](#24-verify-ingestion)

3. [Project Setup untuk Developer Baru](#bagian-3-project-setup-untuk-developer-baru)
   - [3.1 Prerequisites](#31-prerequisites)
   - [3.2 Clone Repository](#32-clone-repository)
   - [3.3 Backend Setup](#33-backend-setup)
   - [3.4 Frontend Setup](#34-frontend-setup)
   - [3.5 Running Complete System](#35-running-complete-system)
   - [3.6 Troubleshooting Common Errors](#36-troubleshooting-common-errors)

4. [Git & GitHub Workflow](#bagian-4-git--github-workflow)
   - [4.1 Struktur Repository](#41-struktur-repository)
   - [4.2 Nested .gitignore Problem](#42-masalah-frontend-punya-gitignore-sendiri)
   - [4.3 Best Practice: .env.example Files](#43-best-practice-envexample-files)
   - [4.4 Branching Strategy](#44-branching-strategy-untuk-tim)
   - [4.5 .gitignore Cheat Sheet](#45-gitignore-cheat-sheet)
   - [4.6 Emergency: Accidentally Committed Secrets](#46-emergency-accidentally-committed-secrets)

---

# BAGIAN 1: Google Cloud Platform Setup

## 1.1 Membuat GCP Project

### 🚀 Langkah-langkah:

**Step 1:** Buka Google Cloud Console
- URL: https://console.cloud.google.com
- Login dengan Google Account kamu

**Step 2:** Navigasi ke Project Creation
1. Klik **Navigation Menu** (☰) di pojok kiri atas
2. Pilih **IAM & Admin** → **Create a Project**
3. Atau bisa langsung klik dropdown project di top bar → **NEW PROJECT**

**Step 3:** Isi Detail Project
- **Project name:** `korea-japan-rag-prod` (atau nama yang kamu inginkan)
- **Organization:** Pilih jika ada, atau biarkan "No organization"
- **Location:** Biarkan default atau pilih folder jika ada
- Klik **CREATE**

**Step 4:** Copy Project ID
- Setelah project dibuat, buka **Dashboard**
- Di card "Project Info", lihat **Project ID** (bukan Project name!)
- Contoh: `korea-japan-rag-prod-123456`
- **Catat Project ID ini** - kamu akan membutuhkannya di `.env` file

> 💡 **Tips:** Project ID harus unique di seluruh GCP, jadi kadang perlu tambahkan angka atau huruf random

> ⚠️ **Warning:** Project ID tidak bisa diubah setelah dibuat! Pastikan sudah benar sebelum melanjutkan.

---

## 1.2 Mengaktifkan APIs yang Diperlukan

Berdasarkan dependencies di `package.json` dan kebutuhan backend, kamu perlu enable beberapa APIs berikut:

### 📋 Daftar APIs yang Wajib Diaktifkan:

1. ✅ **Vertex AI API** - untuk RAG & embeddings
2. ✅ **Cloud Storage API** - untuk upload dokumen
3. ✅ **Firestore API** - untuk database
4. ✅ **Document AI API** - untuk ekstraksi teks PDF
5. ✅ **Cloud Run API** - untuk deployment backend

### 🔧 Cara Enable APIs (Detail untuk SETIAP API):

**Metode 1: Via Console (UI) - RECOMMENDED untuk pemula**

#### Enable Vertex AI API:
1. Buka Navigation Menu (☰) → **APIs & Services** → **Library**
2. Di search bar, ketik: `Vertex AI API`
3. Klik hasil pertama: **Vertex AI API**
4. Klik tombol biru **ENABLE**
5. Tunggu 10-30 detik sampai muncul halaman API details
6. ✅ Verify: Lihat status "API enabled" dengan tombol **MANAGE**

#### Enable Cloud Storage API:
1. Navigation Menu → **APIs & Services** → **Library**
2. Search: `Cloud Storage API`
3. Klik hasil: **Cloud Storage API**
4. Klik **ENABLE**
5. ✅ Verify: Status berubah jadi "Enabled"

#### Enable Firestore API:
1. Navigation Menu → **APIs & Services** → **Library**
2. Search: `Cloud Firestore API`
3. Klik hasil: **Cloud Firestore API**
4. Klik **ENABLE**
5. ✅ Verify: Lihat "API enabled" di halaman overview

#### Enable Document AI API:
1. Navigation Menu → **APIs & Services** → **Library**
2. Search: `Document AI API`
3. Klik hasil: **Cloud Document AI API**
4. Klik **ENABLE**
5. ✅ Verify: Status "Enabled" muncul

#### Enable Cloud Run API:
1. Navigation Menu → **APIs & Services** → **Library**
2. Search: `Cloud Run API`
3. Klik hasil: **Cloud Run Admin API**
4. Klik **ENABLE**
5. ✅ Verify: Halaman management muncul

**Metode 2: Via gcloud CLI (untuk advanced user)**

```bash
# Set project
gcloud config set project korea-japan-rag-prod

# Enable semua APIs sekaligus
gcloud services enable \
  aiplatform.googleapis.com \
  storage-api.googleapis.com \
  firestore.googleapis.com \
  documentai.googleapis.com \
  run.googleapis.com
```

### ✅ Verify Semua APIs Enabled:

1. Navigation Menu → **APIs & Services** → **Dashboard**
2. Scroll ke section **Enabled APIs & services**
3. Pastikan semua 5 APIs di atas ada dalam list

> 💡 **Tips:** Kadang API butuh beberapa menit untuk fully activated. Jika error saat pertama kali digunakan, tunggu 5 menit dan coba lagi.

---

## 1.3 Membuat API Keys

> ⚠️ **PENTING:** Untuk project ini, kita akan **TIDAK menggunakan API Keys** karena lebih aman pakai **Service Account** (lihat section 1.4). Section ini hanya untuk informasi jika suatu saat kamu butuh API Key untuk service lain.

### 🔑 Kapan Pakai API Key vs Service Account?

| Feature | API Key | Service Account |
|---------|---------|-----------------|
| **Keamanan** | ❌ Less secure (siapa saja bisa pakai jika bocor) | ✅ More secure (butuh file JSON khusus) |
| **Use Case** | Public APIs (Maps, YouTube) | Backend servers (seperti project kita) |
| **Restrictions** | HTTP referrers, IP address | IAM roles & permissions |
| **Best For** | Frontend apps | Backend servers & Cloud Functions |

**Untuk project RAG ini:** Kita pakai **Service Account** (lanjut ke section 1.4)

### 📝 Cara Membuat API Key (informasi saja):

**Step 1:** Navigasi
- Navigation Menu → **APIs & Services** → **Credentials**

**Step 2:** Create
- Klik **+ CREATE CREDENTIALS** (top bar)
- Pilih **API key**

**Step 3:** Restrict (untuk keamanan)
- Setelah dibuat, klik nama API key yang baru
- Tab **API restrictions**: Pilih "Restrict key"
- Centang hanya APIs yang dibutuhkan
- Tab **Application restrictions**: Pilih "HTTP referrers" untuk web apps
- Klik **SAVE**

**Step 4:** Copy & Save
- Copy API key
- Simpan di password manager atau `.env` file (jangan commit ke Git!)

> ⚠️ **Warning:** Jangan pernah hardcode API key di source code! Selalu pakai environment variables.

---

## 1.4 Service Account Setup (PENTING!)

### 🤖 Apa itu Service Account?

**Analogi sederhana:**
- **API Key** = seperti password umum yang bisa dipakai siapa saja
- **Service Account** = seperti akun "robot" khusus dengan ID card dan permissions tertentu

**Kenapa lebih aman?**
- Butuh file JSON credential yang harus di-download
- Bisa dibatasi permission-nya dengan IAM roles
- Bisa di-rotate (ubah credential) tanpa ubah code
- Lebih mudah di-audit aksesnya

### 🚀 Langkah-langkah Membuat Service Account:

#### Step 1: Navigasi ke Service Accounts
1. Navigation Menu (☰) → **IAM & Admin** → **Service Accounts**
2. Atau langsung: https://console.cloud.google.com/iam-admin/serviceaccounts

#### Step 2: Create Service Account
1. Klik **+ CREATE SERVICE ACCOUNT** (top bar)
2. Isi form:
   - **Service account name:** `rag-backend-service`
   - **Service account ID:** (auto-generate, contoh: `rag-backend-service`)
   - **Description:** `Service account for RAG backend operations - Korea Japan project`
3. Klik **CREATE AND CONTINUE**

#### Step 3: Grant Roles (SANGAT PENTING!)

Berdasarkan kebutuhan backend (lihat `app.js` dan `ingestion.js`), tambahkan roles berikut:

**Role 1: Vertex AI User**
- Klik dropdown **Select a role**
- Search: `Vertex AI User`
- Pilih: **Vertex AI User**
- Purpose: Untuk generate embeddings & RAG queries

**Role 2: Storage Admin**
- Klik **+ ADD ANOTHER ROLE**
- Search: `Storage Admin`
- Pilih: **Storage Admin**
- Purpose: Upload/download dokumen dari Cloud Storage

**Role 3: Cloud Datastore User**
- Klik **+ ADD ANOTHER ROLE**
- Search: `Cloud Datastore User`
- Pilih: **Cloud Datastore User**
- Purpose: Read/write data ke Firestore

**Role 4: Cloud Run Invoker** (untuk deployment nanti)
- Klik **+ ADD ANOTHER ROLE**
- Search: `Cloud Run Invoker`
- Pilih: **Cloud Run Invoker**
- Purpose: Deploy backend ke Cloud Run

**Role 5: Document AI API User**
- Klik **+ ADD ANOTHER ROLE**
- Search: `Document AI API User`
- Pilih: **Document AI API User**
- Purpose: Ekstraksi teks dari PDF

5. Setelah semua roles ditambahkan, klik **CONTINUE**

#### Step 4: Grant Users Access (opsional)
- Skip this step (klik **DONE**)
- Atau tambahkan email kamu jika ingin akses ke service account

#### Step 5: Download JSON Key (CRITICAL!)

1. Di halaman Service Accounts, klik pada service account yang baru dibuat (`rag-backend-service@...`)
2. Tab **KEYS** (di top menu)
3. Klik **ADD KEY** → **Create new key**
4. Pilih **JSON** (default)
5. Klik **CREATE**
6. File JSON akan otomatis ter-download (nama: `korea-japan-rag-prod-xxxxx.json`)

**IMPORTANT:** File ini adalah "kunci" backend kamu untuk akses GCP!

#### Step 6: Setup JSON Key di Project

1. **Rename file** yang ter-download menjadi: `service-account.json`
   ```bash
   mv ~/Downloads/korea-japan-rag-prod-xxxxx.json backend/service-account.json
   ```

2. **Pindahkan ke folder backend:**
   ```bash
   # Dari root project
   cp ~/Downloads/service-account.json backend/service-account.json
   ```

3. **Verify file ada di lokasi yang benar:**
   ```bash
   ls -la backend/service-account.json
   # Output: -rw-r--r-- 1 user staff 2345 Oct 26 12:00 backend/service-account.json
   ```

4. **Pastikan file ini di .gitignore** (sudah ada di `.gitignore` yang kamu upload):
   ```gitignore
   # Backend .gitignore (sudah correct)
   service-account.json
   serviceAccountKey.json
   *.json.key
   ```

#### Step 7: Set di Environment Variable

Di file `backend/.env`, tambahkan:
```env
GOOGLE_APPLICATION_CREDENTIALS=./service-account.json
```

> 💡 **How it works:** Backend akan auto-load credential saat startup (lihat `app.js` line untuk `initializeFirebaseAdmin()`)

### ✅ Verify Service Account Setup:

1. Check file exists:
   ```bash
   cd backend
   cat service-account.json | head -n 5
   # Output harus menampilkan JSON dengan "type": "service_account"
   ```

2. Test backend startup:
   ```bash
   npm run dev
   # Look for log: "✓ Firebase Admin initialized"
   ```

### 🔐 Security Best Practices:

- ❌ **NEVER** commit `service-account.json` ke Git
- ❌ **NEVER** share file ini via email/Slack
- ❌ **NEVER** hardcode content-nya di code
- ✅ **ALWAYS** keep in `.gitignore`
- ✅ **ALWAYS** use environment variable untuk path
- ✅ **ROTATE keys** setiap 90 hari (best practice)

> ⚠️ **If compromised:** Go to IAM → Service Accounts → Klik service account → Keys tab → Delete the key → Create new key → Update di backend

---

## 1.5 Firestore Database Setup

Firestore adalah NoSQL database yang digunakan untuk menyimpan:
- User data (dari Firebase Auth)
- Chat sessions & history
- Document metadata (dari ingestion pipeline)

### 🚀 Langkah-langkah Setup:

#### Step 1: Navigate to Firestore
1. Navigation Menu (☰) → **Firestore Database**
2. Atau langsung: https://console.cloud.google.com/firestore

#### Step 2: Create Database
1. Klik **CREATE DATABASE**
2. **Pilih mode:** **Native mode** (PENTING! bukan Datastore mode)
   
   > 💡 **Perbedaan:**
   > - **Native mode:** Full Firestore features, realtime, mobile SDK
   > - **Datastore mode:** Legacy, untuk compatibility dengan App Engine
   > 
   > **Untuk project ini:** Pilih **Native mode**

3. **Select location:**
   - Pilih: `asia-southeast2 (Jakarta)` (sesuai `.env.example` GCP_REGION)
   - Atau pilih region terdekat dengan user
   
   > 💡 **Tips:** Pilih region yang sama dengan Cloud Storage & Cloud Run untuk latency yang lebih baik

4. Klik **CREATE DATABASE**
5. Tunggu 1-2 menit sampai database ready

#### Step 3: Set Security Rules (Development)

1. Setelah database created, klik tab **Security** atau https://console.firebase.google.com/u/0/project/korea-japan-rag/firestore/databases/-default-/rules?hl=id
2. Replace default rules dengan:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow authenticated users to read/write their own data
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Allow authenticated users to read/write their own sessions
    match /sessions/{sessionId} {
      allow read, write: if request.auth != null;
    }
    
    // Allow authenticated users to read documents (knowledge base)
    match /documents/{docId} {
      allow read: if request.auth != null;
      allow write: if false; // Only backend can write
    }
    
    // Default: Deny all other access
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

3. Klik **PUBLISH**

> ⚠️ **Security Note:** Rules di atas cocok untuk development. Untuk production, perlu lebih strict:
> - Validate data structure
> - Check user roles
> - Rate limiting
> - Field-level permissions

#### Step 4: Create Collections (Opsional)

Firestore akan otomatis create collections saat pertama kali ada data. Tapi kamu bisa create manual untuk testing:

1. Tab **Data**
2. Klik **+ Start collection**
3. Collection ID: `users` → **Next**
4. Add dummy document:
   - Document ID: (auto-generate)
   - Field: `email` (string) = `test@example.com`
   - Field: `createdAt` (timestamp) = (pilih dari date picker)
5. Klik **SAVE**

Repeat untuk collections: `sessions`, `documents`

#### Step 5: Verify di Backend

Di `backend/.env`, pastikan ada:
```env
FIRESTORE_COLLECTION_USERS=users
FIRESTORE_COLLECTION_SESSIONS=sessions
FIRESTORE_COLLECTION_DOCUMENTS=documents
```

Test dengan backend:
```bash
cd backend
npm run dev
# Look for: "✓ Firebase Admin initialized"
```

### 📊 Firestore Collections Structure:

**Collection: `users`**
```json
{
  "uid": "firebase-uid-123",
  "email": "user@example.com",
  "displayName": "John Doe",
  "photoURL": "https://...",
  "createdAt": "2025-10-26T12:00:00Z",
  "lastLoginAt": "2025-10-26T14:30:00Z"
}
```

**Collection: `sessions`**
```json
{
  "sessionId": "uuid-v4",
  "userId": "firebase-uid-123",
  "title": "Pertanyaan tentang visa Korea",
  "messages": [
    {
      "role": "user",
      "content": "Bagaimana cara apply visa kerja ke Korea?",
      "timestamp": "2025-10-26T14:30:00Z"
    },
    {
      "role": "assistant",
      "content": "Untuk apply visa kerja ke Korea...",
      "timestamp": "2025-10-26T14:30:05Z"
    }
  ],
  "createdAt": "2025-10-26T14:30:00Z",
  "updatedAt": "2025-10-26T14:35:00Z"
}
```

**Collection: `documents`**
```json
{
  "docId": "10-jurus-korea",
  "title": "10 Jurus Selamat Kerja di Korea",
  "fileName": "10_jurus_selamat_kerja_di_Korea.pdf",
  "gcsUri": "gs://kb-official/documents/10_jurus_selamat_kerja_di_Korea.pdf",
  "pageCount": 25,
  "chunkCount": 42,
  "language": "id",
  "ingestedAt": "2025-10-26T12:00:00Z"
}
```

---

## 1.6 Cloud Storage Bucket Setup

Cloud Storage digunakan untuk menyimpan dokumen PDF yang akan di-ingest ke knowledge base.

### 🚀 Langkah-langkah Setup:

#### Step 1: Navigate to Cloud Storage
1. Navigation Menu (☰) → **Cloud Storage** → **Buckets**
2. Atau langsung: https://console.cloud.google.com/storage

#### Step 2: Create Bucket
1. Klik **CREATE BUCKET** (top bar)
2. **Name your bucket:**
   - Bucket name: `kb-official` (sesuai `.env.example` GCS_BUCKET_NAME)
   - Atau nama lain (unique globally), tapi update di `.env`
   
   > 💡 **Tips:** Bucket name harus lowercase, no spaces, no special chars (kecuali hyphen)

3. **Choose where to store your data:**
   - Location type: **Region** (untuk performance)
   - Location: **asia-southeast2 (Jakarta)** (sesuai `.env.example`)

4. **Choose a storage class:**
   - Select: **Standard** (untuk data yang sering diakses)

5. **Choose how to control access:**
   - Access control: **Uniform** (recommended untuk simplicity)

6. **Advanced settings (optional):**
   - Encryption: Google-managed key (default)
   - Retention: None
   - Lifecycle: None (bisa set nanti jika perlu auto-delete old files)

7. Klik **CREATE**

#### Step 3: Create Folder Structure

1. Buka bucket `kb-official` yang baru dibuat
2. Klik **CREATE FOLDER** (top bar)
3. Folder name: `documents` → **CREATE**
4. Repeat untuk folders lain (opsional):
   - `temp/` - untuk temporary uploads
   - `processed/` - untuk dokumen yang sudah di-ingest

> 💡 **Note:** Folders di GCS sebenarnya hanya "prefix" untuk object names, bukan folder fisik seperti di OS

#### Step 4: Grant Access ke Service Account

**IMPORTANT:** Backend perlu akses untuk read/write dokumen di bucket ini.

1. Di halaman bucket, klik tab **PERMISSIONS**
2. Klik **GRANT ACCESS**
3. **Add principals:**
   - New principals: `rag-backend-service@korea-japan-rag.iam.gserviceaccount.com`
   - (Copy dari IAM → Service Accounts → Email column)
4. **Assign roles:**
   - Role: **Storage Object Admin**
   - (Ini sudah di-set di Step 1.4, tapi double-check di sini)
5. Klik **SAVE**

#### Step 5: Verify Bucket di Backend

Di `backend/.env`, pastikan ada:
```env
GCS_BUCKET_NAME=kb-official
GCS_BUCKET_PATH=documents/
```

Test upload (setelah backend running):
```bash
# Test dengan gsutil (jika sudah install gcloud SDK)
echo "Test file" > test.txt
gsutil cp test.txt gs://kb-official/documents/
gsutil ls gs://kb-official/documents/
# Output harus: gs://kb-official/documents/test.txt
```

### 📋 Best Practices:

**Naming Convention untuk Dokumen:**
```
documents/
├── korea/
│   ├── visa_guide_korea_2025.pdf
│   ├── worker_rights_korea.pdf
│   └── housing_guide_korea.pdf
├── japan/
│   ├── jlpt_preparation.pdf
│   ├── visa_guide_japan_2025.pdf
│   └── cultural_tips_japan.pdf
└── general/
    ├── resume_template.pdf
    └── interview_tips.pdf
```

**Lifecycle Management (opsional):**
```bash
# Auto-delete files older than 365 days
gsutil lifecycle set lifecycle.json gs://kb-official

# lifecycle.json:
{
  "lifecycle": {
    "rule": [
      {
        "action": {"type": "Delete"},
        "condition": {"age": 365}
      }
    ]
  }
}
```

---

## 1.7 Document AI Processor Setup (belum cik)

Document AI digunakan untuk ekstraksi teks dari PDF dengan OCR berkualitas tinggi.

### 🚀 Langkah-langkah Setup:

#### Step 1: Navigate to Document AI
1. Navigation Menu (☰) → **Artificial Intelligence** → **Document AI**
2. Atau langsung: https://console.cloud.google.com/ai/document-ai

#### Step 2: Enable Document AI API (jika belum)
- Jika muncul prompt "Enable API", klik **ENABLE**
- Tunggu 30-60 detik

#### Step 3: Create Processor
1. Klik **CREATE PROCESSOR** atau **EXPLORE PROCESSORS**
2. **Select processor type:**
   - Category: **Form Parsers**
   - Processor: **Document OCR** (recommended) atau **Form Parser**
   
   > 💡 **Perbedaan:**
   > - **Document OCR:** General OCR, support multi-language, good for text-heavy PDFs
   > - **Form Parser:** Lebih bagus untuk formulir/forms dengan fields terstruktur
   > 
   > **Untuk project ini:** Pilih **Document OCR**

3. **Processor details:**
   - Processor name: `rag-pdf-ocr`
   - Region: **us (United States)** (Document AI hanya available di beberapa regions)
   
   > ⚠️ **Note:** Region untuk Document AI berbeda dengan region GCS/Cloud Run. Ini normal!

4. Klik **CREATE**

#### Step 4: Copy Processor ID

1. Setelah processor dibuat, klik pada processor name
2. Copy **Processor ID** dari halaman details
   - Format: `1234567890abcdef` (hexadecimal string)
   - Location: Di top section, label "Processor ID"

3. **Catat Processor ID ini** untuk `.env` file

#### Step 5: Update .env File

Di `backend/.env`, tambahkan:
```env
DOCUMENT_AI_PROCESSOR_ID=1234567890abcdef
DOCUMENT_AI_LOCATION=us
```

> 💡 **Why `us` location?** Document AI belum support asia-southeast2. Backend akan handle cross-region calls automatically.

#### Step 6: Test Processor (Optional)

1. Di halaman processor, klik tab **UPLOAD TEST DOCUMENT**
2. Upload sample PDF
3. Klik **PROCESS**
4. Review extracted text di output panel

**Expected output:**
```json
{
  "document": {
    "text": "Extracted text from PDF...",
    "pages": [
      {
        "pageNumber": 1,
        "dimension": { "width": 8.5, "height": 11 },
        "paragraphs": [...]
      }
    ]
  }
}
```

### 📊 Pricing Information:

Document AI pricing (per 1000 pages):
- First 1000 pages/month: **FREE**
- After 1000 pages: ~$1.50 per 1000 pages

> 💡 **Tips:** Untuk development, 1000 pages free tier sudah cukup. Production bisa consider caching hasil ekstraksi.

### 🔧 How It Works in Backend:

Lihat `backend/src/services/ingestion.js` line 36-70 untuk implementasi:

```javascript
const extractTextFromPDF = async (gcsUri) => {
  // 1. Download PDF dari GCS
  const [fileContent] = await file.download();
  
  // 2. Call Document AI processor
  const request = {
    name: `projects/${projectId}/locations/us/processors/${processorId}`,
    rawDocument: {
      content: fileContent.toString('base64'),
      mimeType: 'application/pdf'
    }
  };
  
  const [result] = await docAIClient.processDocument(request);
  
  // 3. Return extracted text
  return {
    text: result.document.text,
    pageCount: result.document.pages.length
  };
};
```

---

## 1.8 Vertex AI Matching Engine (OPSIONAL)

> 💡 **Note:** Section ini OPSIONAL untuk MVP. Backend bisa berjalan tanpa Matching Engine dengan fallback ke simple embedding search.

Matching Engine adalah fully-managed vector database untuk semantic search berkecepatan tinggi.

### 🤔 Kapan Perlu Matching Engine?

**Pakai Matching Engine jika:**
- Knowledge base > 10,000 dokumen
- Perlu sub-second query latency
- Production scale dengan high traffic

**Skip Matching Engine jika:**
- MVP / prototype phase
- Knowledge base < 1000 dokumen
- Budget terbatas

### 🚀 Setup Matching Engine (Simplified):

#### Step 1: Navigate to Vertex AI
1. Navigation Menu → **Artificial Intelligence** → **Vertex AI** → **Matching Engine**
2. Atau: https://console.cloud.google.com/vertex-ai/matching-engine

#### Step 2: Create Index
1. Klik **CREATE INDEX**
2. **Index details:**
   - Display name: `rag-embeddings-index`
   - Description: `Vector index for RAG knowledge base`
3. **Index data:**
   - Dimension: `768` (untuk text-embedding-004 model)
   - Distance metric: **DOT_PRODUCT_DISTANCE**
4. **Algorithm config:**
   - Use: **Tree-AH** (recommended for text embeddings)
5. Klik **CREATE**

> ⚠️ **Note:** Creating index bisa займет 30-60 menit tergantung data size

#### Step 3: Deploy Index to Endpoint
1. Setelah index ready, klik **DEPLOY TO ENDPOINT**
2. **Endpoint details:**
   - Display name: `rag-endpoint`
   - Region: `asia-southeast2`
3. **Machine type:** `n1-standard-2` (untuk MVP)
4. Klik **DEPLOY**

#### Step 4: Get Endpoint ID

Copy **Endpoint ID** dari halaman endpoint details, update di `.env`:
```env
VERTEX_AI_ENDPOINT_ID=1234567890
VERTEX_AI_INDEX_ENDPOINT=projects/123/locations/asia-southeast2/indexEndpoints/1234567890
```

### 💰 Pricing Alert:

Matching Engine pricing:
- Index: ~$0.40 per GB per month
- Endpoint: ~$0.50 per hour per node (n1-standard-2)

**For MVP:** Consider using in-memory vector search instead (free, included in backend code as fallback)

---

# BAGIAN 2: Document Ingestion untuk Knowledge Base

## 2.1 Persiapan Dokumen

Ingestion pipeline support format berikut:
- ✅ **PDF** (recommended) - via Document AI OCR
- ✅ **TXT** - direct text extraction
- ✅ **DOCX** - via text parser (jika diimplementasikan)

### 📋 Contoh Dokumen Knowledge Base:

**Korea-related:**
- `10_jurus_selamat_kerja_di_Korea.pdf`
- `visa_guide_korea_2025.pdf`
- `housing_tips_korea.pdf`
- `korean_workplace_culture.pdf`

**Japan-related:**
- `jlpt_study_guide.pdf`
- `visa_guide_japan_2025.pdf`
- `japanese_business_etiquette.pdf`

### ✅ Pre-ingestion Checklist:

**Document Quality:**
- [ ] PDF readable (bukan scan dengan quality rendah)
- [ ] Text-based PDF (bukan pure image PDF, tapi OCR bisa handle ini)
- [ ] File size < 20 MB per file (untuk optimal processing)
- [ ] Bahasa Indonesia atau English (model support keduanya)

**Naming Convention:**
```
documents/
├── korea/
│   └── visa_guide_korea_2025.pdf  ✅ Good
│   └── visaguidekorea.pdf          ❌ Bad (no separators)
│   └── doc1.pdf                     ❌ Bad (not descriptive)
└── japan/
    └── jlpt-n3-guide.pdf            ✅ Good
    └── JLPT Guide.pdf               ⚠️ Okay (space bisa jadi issue di CLI)
```

> 💡 **Best practice:** Use `snake_case` or `kebab-case`, avoid spaces

---

## 2.2 Upload Dokumen ke GCS

### 🚀 Method 1: Via Console (UI) - RECOMMENDED untuk pemula

#### Step 1: Navigate to Bucket
1. Buka Cloud Storage → Buckets → `kb-official`
2. Klik folder `documents/`

#### Step 2: Upload File
1. Klik **UPLOAD FILES** (top bar)
2. Select dokumen PDF dari komputer kamu
3. Tunggu upload selesai (progress bar akan muncul)

#### Step 3: Verify Upload
1. File akan muncul di list dengan icon PDF
2. Klik file → check details:
   - Name: `10_jurus_selamat_kerja_di_Korea.pdf`
   - Size: (contoh: 2.5 MB)
   - Created: (timestamp)

#### Step 4: Get GCS URI
1. Di halaman file details, copy **gsutil URI**
2. Format: `gs://kb-official/documents/10_jurus_selamat_kerja_di_Korea.pdf`
3. **Catat URI ini** - kamu perlu untuk ingestion

> 💡 **Shortcut:** Klik icon "⋮" di sebelah file → "Copy gsutil URI"

### 🚀 Method 2: Via gsutil CLI (untuk advanced user)

#### Step 1: Install Google Cloud SDK (jika belum)
```bash
# Mac
brew install --cask google-cloud-sdk

# Linux
curl https://sdk.cloud.google.com | bash
exec -l $SHELL

# Windows
# Download installer dari: https://cloud.google.com/sdk/docs/install
```

#### Step 2: Authenticate
```bash
gcloud auth login
gcloud config set project korea-japan-rag-prod
```

#### Step 3: Upload Single File
```bash
gsutil cp 10_jurus_selamat_kerja_di_Korea.pdf gs://kb-official/documents/
```

**Expected output:**
```
Copying file://10_jurus_selamat_kerja_di_Korea.pdf...
/ [1 files][  2.5 MiB/  2.5 MiB]
Operation completed over 1 objects/2.5 MiB.
```

#### Step 4: Upload Multiple Files
```bash
# Upload all PDFs dari folder local
gsutil -m cp korea/*.pdf gs://kb-official/documents/korea/
gsutil -m cp japan/*.pdf gs://kb-official/documents/japan/

# -m flag = parallel upload (faster)
```

#### Step 5: Verify
```bash
gsutil ls gs://kb-official/documents/
```

**Expected output:**
```
gs://kb-official/documents/10_jurus_selamat_kerja_di_Korea.pdf
gs://kb-official/documents/korea/
gs://kb-official/documents/japan/
```

### 📋 Batch Upload Script (untuk banyak files):

Create file `upload-docs.sh`:
```bash
#!/bin/bash

BUCKET="gs://kb-official/documents"
LOCAL_DIR="./knowledge-base"

echo "Uploading documents to GCS..."

# Upload with progress
gsutil -m cp -r "$LOCAL_DIR"/* "$BUCKET/"

echo "✓ Upload complete!"
echo "Files uploaded:"
gsutil ls -r "$BUCKET/"
```

Run:
```bash
chmod +x upload-docs.sh
./upload-docs.sh
```

---

## 2.3 Menjalankan Ingestion Script

### 🔄 Ingestion Pipeline Overview:

Berdasarkan `ingestion.js`, pipeline steps:
1. **Extract** - Document AI ekstraksi teks dari PDF
2. **Clean** - Remove noise, normalize whitespace
3. **Chunk** - Split into 600-token chunks dengan 100-token overlap
4. **Embed** - Generate vector embeddings via Vertex AI
5. **Store** - Save embeddings + metadata ke Firestore/Matching Engine

### 🚀 Method 1: Via API Endpoint (Recommended)

#### Prerequisites:
- Backend harus running (`npm run dev`)
- Document sudah di-upload ke GCS

#### Step 1: Test Health Check
```bash
curl http://localhost:8080/health
```

**Expected:**
```json
{
  "status": "healthy",
  "services": {
    "firestore": "connected",
    "vertexAI": "initialized"
  }
}
```

#### Step 2: Trigger Ingestion

**Simple ingestion:**
```bash
curl -X POST http://localhost:8080/api/ingest \
  -H "Content-Type: application/json" \
  -d '{
    "gcsUri": "gs://kb-official/documents/10_jurus_selamat_kerja_di_Korea.pdf"
  }'
```

**With metadata:**
```bash
curl -X POST http://localhost:8080/api/ingest \
  -H "Content-Type: application/json" \
  -d '{
    "gcsUri": "gs://kb-official/documents/10_jurus_selamat_kerja_di_Korea.pdf",
    "metadata": {
      "title": "10 Jurus Selamat Kerja di Korea",
      "source": "KADA Digital Academy",
      "language": "id",
      "version": "2025.1"
    }
  }'
```

**Expected response:**
```json
{
  "success": true,
  "docId": "10_jurus_selamat_kerja_di_Korea.pdf",
  "chunkCount": 42,
  "metadata": {
    "title": "10 Jurus Selamat Kerja di Korea",
    "pageCount": 25,
    "ingestedAt": "2025-10-26T12:00:00.000Z"
  }
}
```

#### Step 3: Monitor Logs

Di terminal backend, kamu akan lihat:
```
[2025-10-26T12:00:00.000Z] [INFO] Memulai ingestion pipeline { gcsUri: 'gs://...' }
[2025-10-26T12:00:05.000Z] [INFO] Ekstraksi teks berhasil { fileName: '10_jurus...', textLength: 45000 }
[2025-10-26T12:00:08.000Z] [INFO] Chunking selesai { totalChunks: 42 }
[2025-10-26T12:00:25.000Z] [INFO] Generate embeddings berhasil { totalEmbeddings: 42 }
[2025-10-26T12:00:30.000Z] [INFO] Ingestion pipeline berhasil { docId: '10_jurus...', chunkCount: 42 }
```

### 🚀 Method 2: Standalone Script

Untuk batch processing atau manual ingestion tanpa API.

#### Step 1: Create Ingestion Script

Create file `backend/scripts/ingest-document.js`:
```javascript
import { ingestDocument } from '../src/services/ingestion.js';
import logger from '../src/config/logger.js';

// List dokumen yang akan di-ingest
const documents = [
  {
    gcsUri: 'gs://kb-official/documents/10_jurus_selamat_kerja_di_Korea.pdf',
    metadata: {
      title: '10 Jurus Selamat Kerja di Korea',
      source: 'KADA Digital Academy',
      language: 'id'
    }
  },
  {
    gcsUri: 'gs://kb-official/documents/visa_guide_korea_2025.pdf',
    metadata: {
      title: 'Korea Visa Guide 2025',
      source: 'KADA Digital Academy',
      language: 'id'
    }
  }
];

// Main function
const main = async () => {
  logger.info('Starting batch ingestion...');
  
  for (const doc of documents) {
    try {
      logger.info(`Processing: ${doc.metadata.title}`);
      const result = await ingestDocument(doc.gcsUri, doc.metadata);
      logger.info(`✓ Success: ${result.docId} (${result.chunkCount} chunks)`);
    } catch (error) {
      logger.error(`✗ Failed: ${doc.gcsUri}`, { error: error.message });
    }
  }
  
  logger.info('Batch ingestion complete!');
};

main();
```

#### Step 2: Run Script
```bash
cd backend
node scripts/ingest-document.js
```

**Expected output:**
```
[INFO] Starting batch ingestion...
[INFO] Processing: 10 Jurus Selamat Kerja di Korea
[INFO] Memulai ingestion pipeline...
[INFO] Ekstraksi teks berhasil { textLength: 45000 }
[INFO] Chunking selesai { totalChunks: 42 }
[INFO] Generate embeddings berhasil { totalEmbeddings: 42 }
[INFO] ✓ Success: 10_jurus_selamat_kerja_di_Korea.pdf (42 chunks)
[INFO] Processing: Korea Visa Guide 2025
...
[INFO] Batch ingestion complete!
```

### ⏱️ Performance Expectations:

| Document Size | Pages | Chunks | Processing Time |
|--------------|-------|--------|-----------------|
| Small (1 MB) | 5-10 | 8-15 | ~30 seconds |
| Medium (5 MB) | 20-30 | 40-60 | ~2 minutes |
| Large (20 MB) | 100+ | 200+ | ~10 minutes |

> 💡 **Tips:** Vertex AI has rate limits (60 requests/minute). Script automatically batches embeddings with delays.

---

## 2.4 Verify Ingestion

### ✅ Step 1: Check Firestore

1. Buka Firestore Console → Collection `documents`
2. Lihat document baru dengan ID = filename
3. Check fields:
   - `title` ✅
   - `fileName` ✅
   - `chunkCount` ✅
   - `ingestedAt` ✅
   - `gcsUri` ✅

### ✅ Step 2: Check Backend Logs

Look for success messages:
```
[INFO] Ingestion pipeline berhasil { docId: '10_jurus...', chunkCount: 42 }
```

### ✅ Step 3: Test RAG Query

Send test query ke chat endpoint:
```bash
curl -X POST http://localhost:8080/api/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <firebase-token>" \
  -d '{
    "message": "Apa saja tips untuk selamat kerja di Korea?",
    "sessionId": "test-session-123"
  }'
```

**Expected response harus include context dari dokumen yang baru di-ingest:**
```json
{
  "response": "Berdasarkan dokumen '10 Jurus Selamat Kerja di Korea', berikut adalah tips penting: ...",
  "sources": [
    {
      "docId": "10_jurus_selamat_kerja_di_Korea.pdf",
      "chunkIndex": 5,
      "relevanceScore": 0.89
    }
  ]
}
```

### 🐛 Troubleshooting Ingestion:

#### Error: "Document AI processor not found"
**Solusi:**
- Check `DOCUMENT_AI_PROCESSOR_ID` di `.env`
- Verify processor exists di Document AI console

#### Error: "Permission denied on GCS bucket"
**Solusi:**
- Check service account has "Storage Object Admin" role
- Verify `service-account.json` file correct

#### Error: "Vertex AI rate limit exceeded"
**Solusi:**
- Wait 60 seconds and retry
- Reduce batch size in `ingestion.js` (currently 5)

#### Ingestion takes too long (>10 minutes for 20-page PDF)
**Possible causes:**
- Document AI processing slow (check region latency)
- Embedding generation hitting rate limits
- Network latency to GCP

**Solutions:**
- Use region closer to Document AI (`us` for processor)
- Increase batch processing timeout
- Check GCP service status: https://status.cloud.google.com

---

# BAGIAN 3: Project Setup untuk Developer Baru

## 3.1 Prerequisites

### 📋 Software Requirements:

Check dengan commands berikut:

```bash
# Node.js (versi 18 atau lebih baru)
node --version
# Expected: v18.x.x atau v20.x.x

# npm (versi 9 atau lebih baru)
npm --version
# Expected: 9.x.x atau 10.x.x

# Git
git --version
# Expected: git version 2.x.x
```

**Jika belum installed:**

**Node.js & npm:**
- Mac: `brew install node`
- Linux: `curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash - && sudo apt-get install -y nodejs`
- Windows: Download dari https://nodejs.org

**Git:**
- Mac: `brew install git`
- Linux: `sudo apt-get install git`
- Windows: Download dari https://git-scm.com

### 🛠️ Optional Tools:

**Google Cloud SDK (untuk gsutil & deployment):**
```bash
# Mac
brew install --cask google-cloud-sdk

# Linux
curl https://sdk.cloud.google.com | bash

# Verify
gcloud --version
```

**VS Code Extensions (recommended):**
- ESLint
- Prettier
- Tailwind CSS IntelliSense
- Firebase
- Thunder Client (for API testing)

---

## 3.2 Clone Repository

### 🚀 Step 1: Clone from GitHub

```bash
# Clone repository
git clone https://github.com/[username]/korea-japan-rag-service.git

# Navigate to project
cd korea-japan-rag-service

# Check structure
ls -la
```

**Expected output:**
```
drwxr-xr-x  backend/
drwxr-xr-x  frontend/
-rw-r--r--  .gitignore
-rw-r--r--  README.md
-rw-r--r--  PROJECT_SETUP_GUIDE.md (this file!)
```

### 🔍 Step 2: Verify Repository Structure

```bash
# Check backend
ls backend/
# Expected: src/, package.json, .env.example, .gitignore

# Check frontend  
ls frontend/
# Expected: src/, package.json, .env.example, .gitignore
```

> ✅ **Good sign:** Both `.env.example` files present, NO `.env` or `service-account.json` in repo

---

## 3.3 Backend Setup

### 📦 Step 1: Install Dependencies

```bash
cd backend
npm install
```

**Expected output:**
```
added 50+ packages, and audited 51 packages in 2m

10 packages are looking for funding
  run `npm fund` for details

found 0 vulnerabilities
```

**Waktu:** ~2-3 menit (tergantung internet speed)

> 💡 **Tips:** Jika error "ERESOLVE" muncul, coba `npm install --legacy-peer-deps`

### 🔐 Step 2: Setup Service Account

**CRITICAL STEP!** Backend tidak akan jalan tanpa ini.

1. **Download service-account.json** dari GCP Console (lihat Section 1.4)
2. **Pindahkan ke folder backend:**
   ```bash
   # Dari Downloads folder
   cp ~/Downloads/korea-japan-rag-prod-xxxxx.json service-account.json
   
   # Verify
   ls -la service-account.json
   # Should show file ~2-3 KB
   ```

3. **Check .gitignore includes service-account.json:**
   ```bash
   cat .gitignore | grep service-account
   # Output: service-account.json
   ```

> ⚠️ **NEVER commit this file to Git!** Already in `.gitignore` for safety.

### 📝 Step 3: Create .env File

```bash
# Copy template
cp .env.example .env

# Verify
ls -la .env
# Should exist now
```

### ✏️ Step 4: Edit .env File

Open `backend/.env` dengan text editor favorit (VS Code, nano, vim):

```bash
# VS Code
code .env

# Or nano
nano .env

# Or vim
vim .env
```

**Fill in ALL variables:**

```env
# === Server Configuration ===
PORT=8080
NODE_ENV=development

# === Google Cloud Platform ===
# IMPORTANT: Ganti dengan project ID kamu dari GCP Console
PROJECT_ID=korea-japan-rag-prod
LOCATION=us-central1
GCP_REGION=asia-southeast2

# === Firebase ===
# Same as PROJECT_ID
FIREBASE_PROJECT_ID=korea-japan-rag-prod
GOOGLE_APPLICATION_CREDENTIALS=./service-account.json

# === Vertex AI ===
VERTEX_AI_MODEL=gemini-1.5-pro
VERTEX_AI_EMBEDDING_MODEL=text-embedding-004
VERTEX_AI_ENDPOINT_ID=
VERTEX_AI_INDEX_ENDPOINT=

# === Firestore ===
FIRESTORE_COLLECTION_USERS=users
FIRESTORE_COLLECTION_SESSIONS=sessions
FIRESTORE_COLLECTION_DOCUMENTS=documents

# === Cloud Storage ===
# IMPORTANT: Ganti dengan bucket name kamu
GCS_BUCKET_NAME=kb-official
GCS_BUCKET_PATH=documents/

# === Document AI ===
# IMPORTANT: Ganti dengan processor ID kamu dari Section 1.7
DOCUMENT_AI_PROCESSOR_ID=abc123xyz
DOCUMENT_AI_LOCATION=us

# === RAG Config ===
RAG_TOP_K=8
RAG_SIMILARITY_THRESHOLD=0.75
RAG_CHUNK_SIZE=600
RAG_CHUNK_OVERLAP=100
RAG_MAX_TOKENS=400

# === Security ===
# Generate random string: openssl rand -hex 32
ADMIN_API_KEY=your-generated-secret-key-here

# === Frontend URL ===
FRONTEND_URL=http://localhost:3000
```

**How to get values:**

| Variable | How to Get |
|----------|-----------|
| `PROJECT_ID` | GCP Console → Dashboard → Project Info |
| `FIREBASE_PROJECT_ID` | Same as PROJECT_ID |
| `GCS_BUCKET_NAME` | Section 1.6 (bucket yang kamu buat) |
| `DOCUMENT_AI_PROCESSOR_ID` | Section 1.7 (processor ID) |
| `ADMIN_API_KEY` | Run: `openssl rand -hex 32` |

> 💡 **Tips:** Save `.env` file with `Ctrl+S` / `Cmd+S`

### ✅ Step 5: Verify Backend Startup

```bash
# Start backend in development mode
npm run dev
```

**Expected output (SUCCESS):**
```
[2025-10-26T12:00:00.000Z] [INFO] Menginisialisasi backend service...
[2025-10-26T12:00:01.500Z] [INFO] ✓ Firebase Admin initialized
[2025-10-26T12:00:02.000Z] [INFO] ✓ Vertex AI client initialized
[2025-10-26T12:00:03.000Z] [INFO] 🚀 Server berjalan di port 8080
[2025-10-26T12:00:03.000Z] [INFO] Environment: development
[2025-10-26T12:00:03.000Z] [INFO] GCP Project: korea-japan-rag-prod
[2025-10-26T12:00:03.000Z] [INFO] Region: asia-southeast2
```

> ✅ **Success indicator:** Semua services initialized tanpa error

**Leave this terminal running** - backend perlu running untuk frontend bisa connect.

### ✅ Step 6: Test Backend Endpoints

**Open new terminal** (keep backend running di terminal pertama):

```bash
# Test health check
curl http://localhost:8080/health

# Expected response:
{
  "status": "healthy",
  "timestamp": "2025-10-26T12:00:00.000Z",
  "uptime": 123.456,
  "services": {
    "firestore": "connected",
    "vertexAI": "initialized"
  }
}
```

```bash
# Test root endpoint
curl http://localhost:8080/

# Expected response:
{
  "service": "Korea-Japan RAG Backend API",
  "version": "1.0.0",
  "status": "running",
  "endpoints": {
    "health": "/health",
    "auth": "/auth/login",
    "chat": "/chat",
    "history": "/history/sessions"
  }
}
```

> ✅ **All green?** Backend setup complete! Move to frontend setup.

---

## 3.4 Frontend Setup

### 📦 Step 1: Install Dependencies

**Open new terminal** (keep backend running):

```bash
cd frontend
npm install
```

**Expected output:**
```
added 200+ packages, and audited 201 packages in 1m

found 0 vulnerabilities
```

**Waktu:** ~1-2 menit

**Packages installed:**
- React 18.3.1
- Vite 5.1.0
- Tailwind CSS 3.4.1
- Firebase 10.8.0
- React Router 6.22.0

### 🔥 Step 2: Setup Firebase Project

Firebase digunakan untuk **user authentication** (Google Sign-In).

#### 2a: Link GCP Project to Firebase

1. Buka [Firebase Console](https://console.firebase.google.com)
2. Klik **Add project**
3. **IMPORTANT:** Select **existing GCP project:** `korea-japan-rag-prod`
   - Jangan create new project!
   - Firebase akan auto-link ke GCP project kamu
4. Confirm Firebase plans (Spark plan = free)
5. Click **Continue**

#### 2b: Enable Google Authentication

1. Di Firebase Console, pilih project kamu
2. Left menu → **Build** → **Authentication**
3. Klik **Get started**
4. Tab **Sign-in method**
5. Klik **Google** → **Enable** toggle → **Save**

#### 2c: Get Web App Config

1. Project Overview (gear icon ⚙️) → **Project settings**
2. Scroll ke **Your apps** section
3. **If no web app exists:**
   - Click **</>** icon (Add app → Web)
   - App nickname: `Korea-Japan RAG Frontend`
   - **Don't check** "Also set up Firebase Hosting"
   - Click **Register app**
4. Copy **Firebase configuration** object:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSyC...",
  authDomain: "korea-japan-rag-prod.firebaseapp.com",
  projectId: "korea-japan-rag-prod",
  storageBucket: "korea-japan-rag-prod.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123"
};
```

**Catat values ini** untuk Step 4.

### 📝 Step 3: Create .env File

```bash
# Copy template
cp .env.example .env

# Verify
ls -la .env
```

### ✏️ Step 4: Edit .env dengan Firebase Config

Open `frontend/.env`:

```bash
code .env
# or nano .env
```

**Fill in with Firebase config dari Step 2c:**

```env
# Backend API URL
# IMPORTANT: Pastikan backend running di port ini
VITE_API_BASE_URL=http://localhost:8080

# Firebase Configuration
# IMPORTANT: Ganti dengan values dari Firebase Console
VITE_FIREBASE_API_KEY=AIzaSyC...
VITE_FIREBASE_AUTH_DOMAIN=korea-japan-rag-prod.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=korea-japan-rag-prod
VITE_FIREBASE_STORAGE_BUCKET=korea-japan-rag-prod.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abc123
```

> 💡 **Note:** All env vars untuk Vite harus prefix dengan `VITE_`

Save file.

### ✅ Step 5: Start Frontend Dev Server

```bash
npm run dev
```

**Expected output:**
```
  VITE v5.1.0  ready in 342 ms

  ➜  Local:   http://localhost:3000/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help
```

> ✅ **Success!** Frontend running di port 3000

### 🌐 Step 6: Test di Browser

1. **Open browser:** http://localhost:3000
2. **You should see:**
   - Login page dengan "Sign in with Google" button
   - Clean UI dengan Tailwind styling

3. **Click "Sign in with Google"**
   - Google popup akan muncul
   - Select your Google account
   - Grant permissions

4. **After login:**
   - Redirected ke chat interface
   - Can send messages
   - Backend akan respond dengan RAG answers

> ✅ **If you can login & chat:** Frontend setup complete!

---

## 3.5 Running Complete System

### 🎯 Full Stack Startup Checklist:

#### Terminal Setup (Need 2 terminals):

**Terminal 1 (Backend):**
```bash
cd backend
npm run dev
# Wait for: "🚀 Server berjalan di port 8080"
```

**Terminal 2 (Frontend):**
```bash
cd frontend
npm run dev
# Wait for: "Local: http://localhost:3000/"
```

#### Browser:
```
1. Open: http://localhost:3000
2. Click "Sign in with Google"
3. Select your account
4. Start chatting!
```

### 📋 System Health Check:

**Backend healthy:**
```bash
curl http://localhost:8080/health
# Status: 200 OK
```

**Frontend accessible:**
```bash
curl http://localhost:3000
# Should return HTML (Vite dev server)
```

**Firebase Auth working:**
- Can click "Sign in with Google" without error
- Google popup appears
- Can select account & grant permissions

**RAG system working:**
- Send message: "Apa tips kerja di Korea?"
- Response references documents from knowledge base
- Sources shown in response

### 🔄 Development Workflow:

**Making changes:**

1. **Backend code change:**
   - File saved automatically
   - Nodemon auto-restarts server
   - Check terminal for restart logs

2. **Frontend code change:**
   - File saved automatically
   - Vite hot-reloads (no full refresh!)
   - Changes visible immediately in browser

**Stopping services:**
```bash
# In each terminal: Ctrl+C (Mac/Linux) or Ctrl+Break (Windows)
```

**Restarting services:**
```bash
# Backend
cd backend && npm run dev

# Frontend
cd frontend && npm run dev
```

---

## 3.6 Troubleshooting Common Errors

### ❌ Error: "Cannot find module 'express'"

**Symptom:**
```
Error: Cannot find module 'express'
    at Function.Module._resolveFilename
```

**Cause:** Dependencies not installed

**Solution:**
```bash
cd backend
npm install
# or if error: npm install --legacy-peer-deps
```

---

### ❌ Error: "GOOGLE_APPLICATION_CREDENTIALS not set"

**Symptom:**
```
Error: Could not load the default credentials.
```

**Cause:** Service account JSON not found or path wrong

**Solution:**
```bash
# 1. Check file exists
ls backend/service-account.json

# 2. Check .env has correct path
cat backend/.env | grep GOOGLE_APPLICATION_CREDENTIALS
# Should show: GOOGLE_APPLICATION_CREDENTIALS=./service-account.json

# 3. If file missing, download from GCP (Section 1.4)

# 4. Restart backend
cd backend && npm run dev
```

---

### ❌ Error: "Firebase: Error (auth/invalid-api-key)"

**Symptom:**
```
Firebase: Error (auth/invalid-api-key)
```

**Cause:** Firebase config di frontend `.env` salah

**Solution:**
```bash
# 1. Verify Firebase config
cat frontend/.env | grep VITE_FIREBASE

# 2. Compare dengan Firebase Console config
# (Project Settings → Your apps → SDK setup)

# 3. Make sure apiKey matches exactly
# Correct: AIzaSyC...
# Wrong: AIza...  (truncated)

# 4. Restart frontend
cd frontend && npm run dev
```

---

### ❌ Error: "CORS policy: No 'Access-Control-Allow-Origin'"

**Symptom di browser console:**
```
Access to XMLHttpRequest at 'http://localhost:8080/api/chat' 
from origin 'http://localhost:3000' has been blocked by CORS policy
```

**Cause:** Backend CORS not configured for frontend URL

**Solution:**
```bash
# 1. Check backend .env
cat backend/.env | grep FRONTEND_URL
# Should be: FRONTEND_URL=http://localhost:3000

# 2. If wrong, fix .env:
echo "FRONTEND_URL=http://localhost:3000" >> backend/.env

# 3. Restart backend (IMPORTANT!)
cd backend
# Stop with Ctrl+C
npm run dev
```

**Alternative:** Check `backend/src/app.js` CORS config:
```javascript
app.use(cors({
  origin: config.server.frontendUrl, // Should be 'http://localhost:3000'
  credentials: true,
}));
```

---

### ❌ Error: "Cannot read properties of undefined (reading 'vertexai')"

**Symptom:**
```
TypeError: Cannot read properties of undefined (reading 'vertexai')
    at initializeVertexAI
```

**Cause:** Vertex AI API not enabled di GCP

**Solution:**
```bash
# Option 1: Enable via Console
# 1. GCP Console → APIs & Services → Library
# 2. Search: "Vertex AI API"
# 3. Click "Enable"
# 4. Wait 1-2 minutes
# 5. Restart backend

# Option 2: Enable via gcloud
gcloud services enable aiplatform.googleapis.com --project=korea-japan-rag-prod

# Verify
gcloud services list --enabled | grep aiplatform
# Should show: aiplatform.googleapis.com
```

---

### ❌ Error: Port already in use (EADDRINUSE)

**Symptom:**
```
Error: listen EADDRINUSE: address already in use :::8080
```

**Cause:** Backend already running, or another process using port 8080

**Solution:**
```bash
# Find process using port 8080
lsof -i :8080
# or on Windows: netstat -ano | findstr :8080

# Kill process
kill -9 <PID>

# Or change port in backend/.env
PORT=8081

# Restart backend
npm run dev
```

---

### ❌ Error: "Failed to fetch" di frontend

**Symptom di browser console:**
```
Failed to fetch
```

**Cause:** Backend not running

**Solution:**
```bash
# 1. Check backend is running
curl http://localhost:8080/health

# 2. If not running:
cd backend
npm run dev

# 3. Check frontend .env has correct API URL
cat frontend/.env | grep VITE_API_BASE_URL
# Should be: VITE_API_BASE_URL=http://localhost:8080
```

---

### ❌ Slow response time (>30 seconds)

**Symptom:**
- Chat message takes very long to respond
- Spinner forever

**Possible causes:**
1. Document AI cold start (first call slow)
2. Vertex AI rate limiting
3. Large knowledge base (too many embeddings)

**Solutions:**
```bash
# 1. Check backend logs for errors
# Look for: "Vertex AI rate limit" or "timeout"

# 2. Reduce RAG_TOP_K in .env
RAG_TOP_K=3  # Instead of 8

# 3. Check GCP service health
# https://status.cloud.google.com

# 4. Verify region latency
# Consider using us-central1 if asia-southeast2 slow
```

---

### 🔧 Debug Mode untuk Deep Troubleshooting:

**Enable verbose logging:**

Backend `.env`:
```env
NODE_ENV=development  # Already default
LOG_LEVEL=debug       # Add this for more logs
```

Frontend debug (browser console):
```javascript
localStorage.setItem('debug', 'true');
```

**Check logs:**
```bash
# Backend logs di terminal
# Look for [DEBUG] lines

# Frontend logs di browser console (F12)
```

---

### 📞 Need More Help?

**Common resources:**
- Backend logs: Check terminal running `npm run dev`
- Frontend logs: Browser DevTools → Console (F12)
- Network errors: Browser DevTools → Network tab
- GCP status: https://status.cloud.google.com
- Firebase status: https://status.firebase.google.com

**For KADA students:**
- Ask mentor/instructor
- Check class Slack/Discord
- Review class recordings

---

# BAGIAN 4: Git & GitHub Workflow

## 4.1 Struktur Repository

### 📁 Correct Repository Structure:

```
korea-japan-rag-service/          ← Git root (di sini .git/ folder)
│
├── .git/                          ← Git internal (auto-generated)
├── .gitignore                     ← Root-level gitignore
├── README.md                      ← Project documentation
├── PROJECT_SETUP_GUIDE.md         ← This file!
│
├── backend/                       ← Backend folder
│   ├── .gitignore                 ✅ Backend-specific gitignore
│   ├── .env.example               ✅ COMMIT this (template)
│   ├── .env                       ❌ DON'T commit (has secrets)
│   ├── service-account.json       ❌ DON'T commit (GCP credentials)
│   ├── package.json               ✅ COMMIT (dependencies list)
│   ├── package-lock.json          ✅ COMMIT (lock file)
│   ├── node_modules/              ❌ DON'T commit (auto-generated)
│   ├── logs/                      ❌ DON'T commit (generated logs)
│   └── src/                       ✅ COMMIT (source code)
│       ├── app.js
│       ├── config/
│       ├── routes/
│       ├── services/
│       └── utils/
│
└── frontend/                      ← Frontend folder
    ├── .gitignore                 ✅ Frontend-specific gitignore
    ├── .env.example               ✅ COMMIT this (template)
    ├── .env                       ❌ DON'T commit (has Firebase keys)
    ├── package.json               ✅ COMMIT
    ├── package-lock.json          ✅ COMMIT
    ├── node_modules/              ❌ DON'T commit
    ├── dist/                      ❌ DON'T commit (build output)
    ├── vite.config.js             ✅ COMMIT (Vite config)
    ├── tailwind.config.js         ✅ COMMIT (Tailwind config)
    ├── postcss.config.js          ✅ COMMIT (PostCSS config)
    ├── index.html                 ✅ COMMIT (HTML entry)
    ├── public/                    ✅ COMMIT (static assets)
    └── src/                       ✅ COMMIT (source code)
        ├── main.jsx
        ├── App.jsx
        ├── components/
        ├── pages/
        └── utils/
```

### 📝 Root .gitignore (Minimal):

Create `korea-japan-rag-service/.gitignore`:
```gitignore
# OS generated files
.DS_Store
.DS_Store?
._*
.Spotlight-V100
.Trashes
ehthumbs.db
Thumbs.db

# IDE
.vscode/
.idea/
*.swp
*.swo
*~

# Logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Misc
.env.local
.env.*.local
```

> 💡 **Important:** Root `.gitignore` untuk general things. Backend & frontend `.gitignore` untuk specific things.

---

## 4.2 Masalah: Frontend Punya .gitignore Sendiri

### 🤔 Problem Scenario:

Kamu punya struktur:
```
Main_Project/
├── .git/              ← Git init di sini
├── backend/
│   └── .gitignore     ← Backend gitignore
└── frontend/
    └── .gitignore     ← Frontend gitignore
```

**Question:** Apakah frontend `.gitignore` akan ter-ignore oleh Git?

**Answer:** ❌ **NO!** Git secara default **respects nested .gitignore files**.

### ✅ How Git Handles Nested .gitignore:

**Git behavior:**
1. Reads root `.gitignore` first
2. Then reads `backend/.gitignore` for files in `backend/` folder
3. Then reads `frontend/.gitignore` for files in `frontend/` folder

**Hierarchical rules:**
```
Root .gitignore:
  ├─ Applies to: ALL files in repo
  └─ Example: .DS_Store, .vscode/

Backend .gitignore:
  ├─ Applies to: Files in backend/ only
  └─ Example: backend/.env, backend/service-account.json

Frontend .gitignore:
  ├─ Applies to: Files in frontend/ only
  └─ Example: frontend/.env, frontend/dist/
```

### 🚀 Correct Workflow untuk Push ke GitHub:

#### Step 1: Initialize Git (Root Level)

```bash
# Navigate to project root
cd korea-japan-rag-service

# Initialize git
git init

# Verify
ls -la .git
# Should show .git/ folder
```

#### Step 2: Verify Root .gitignore

Create `korea-japan-rag-service/.gitignore`:
```gitignore
# Don't ignore subfolders!
# Git will automatically use nested .gitignore files

# Global ignores
.DS_Store
*.log
.vscode/
.idea/
```

> ⚠️ **CRITICAL:** Don't add `backend/` or `frontend/` to root `.gitignore`! This would ignore the entire folders.

#### Step 3: Check Backend .gitignore

Verify `backend/.gitignore` includes:
```gitignore
# Dependencies
node_modules/
package-lock.json  # Some devs prefer to ignore, others commit

# Environment
.env
.env.local
.env.*.local

# Service Account Keys (CRITICAL!)
service-account.json
serviceAccountKey.json
*.json.key

# Logs
logs/*.log
!logs/.gitkeep

# IDE
.vscode/
.idea/
```

#### Step 4: Check Frontend .gitignore

Verify `frontend/.gitignore` includes:
```gitignore
# Dependencies
node_modules/

# Environment
.env
.env.local
.env.*.local

# Build output
dist/
build/
.vite/

# Logs
*.log

# IDE
.vscode/
.idea/
```

#### Step 5: Add All Files

```bash
# From root directory
git add .

# Check what will be committed
git status
```

**Expected output (GOOD):**
```
Changes to be committed:
  (use "git rm --cached <file>..." to unstage)

  new file:   .gitignore
  new file:   README.md
  new file:   PROJECT_SETUP_GUIDE.md
  
  new file:   backend/.env.example         ✅ Good
  new file:   backend/.gitignore           ✅ Good
  new file:   backend/package.json         ✅ Good
  new file:   backend/src/app.js           ✅ Good
  new file:   backend/src/services/ingestion.js  ✅ Good
  ... (more backend src files)
  
  new file:   frontend/.env.example        ✅ Good
  new file:   frontend/.gitignore          ✅ Good
  new file:   frontend/package.json        ✅ Good
  new file:   frontend/src/main.jsx        ✅ Good
  new file:   frontend/src/App.jsx         ✅ Good
  ... (more frontend src files)
```

**What should NOT appear:**
```
❌ backend/.env
❌ backend/service-account.json
❌ backend/node_modules/
❌ frontend/.env
❌ frontend/node_modules/
❌ frontend/dist/
```

> ⚠️ **If you see .env or service-account.json:** STOP! See Section 4.6 for removal steps.

#### Step 6: Commit

```bash
git commit -m "Initial commit: Korea-Japan RAG Web Service

- Backend: Express + Firestore + Vertex AI RAG
- Frontend: React + Vite + Tailwind CSS
- Setup guides and documentation"
```

#### Step 7: Create GitHub Repository

1. Go to https://github.com/new
2. Repository name: `korea-japan-rag-service`
3. Description: `RAG-based web service for Korea & Japan work preparation`
4. **Public** or **Private** (choose based on preference)
5. **DON'T** check "Initialize with README" (we already have one)
6. Click **Create repository**

#### Step 8: Push to GitHub

```bash
# Add remote
git remote add origin https://github.com/[username]/korea-japan-rag-service.git

# Verify remote
git remote -v
# Should show:
# origin  https://github.com/[username]/korea-japan-rag-service.git (fetch)
# origin  https://github.com/[username]/korea-japan-rag-service.git (push)

# Rename branch to main (if needed)
git branch -M main

# Push
git push -u origin main
```

**Expected output:**
```
Enumerating objects: 50, done.
Counting objects: 100% (50/50), done.
Delta compression using up to 8 threads
Compressing objects: 100% (42/42), done.
Writing objects: 100% (50/50), 15.23 KiB | 2.18 MiB/s, done.
Total 50 (delta 5), reused 0 (delta 0), pack-reused 0
To https://github.com/[username]/korea-japan-rag-service.git
 * [new branch]      main -> main
Branch 'main' set up to track remote branch 'main' from 'origin'.
```

#### Step 9: Verify on GitHub

1. Open https://github.com/[username]/korea-japan-rag-service
2. Check files:
   - ✅ `backend/src/` visible
   - ✅ `frontend/src/` visible
   - ✅ `.env.example` files visible
   - ✅ `package.json` files visible
   - ❌ `.env` files NOT visible
   - ❌ `node_modules/` NOT visible
   - ❌ `service-account.json` NOT visible

> ✅ **Success:** All source code pushed, no secrets exposed!

---

## 4.3 Best Practice: .env.example Files

### 🎯 Purpose:

`.env.example` adalah **template** untuk developer baru yang clone repo kamu.

**Why needed:**
- ✅ Show which environment variables are required
- ✅ Provide example format untuk each variable
- ✅ Help new developers setup quickly
- ✅ Document configuration without exposing secrets

### 📝 Backend .env.example (Already in repo):

`backend/.env.example`:
```env
# === Server Configuration ===
PORT=8080
NODE_ENV=development

# === Google Cloud Platform ===
PROJECT_ID=your-project-id
LOCATION=us-central1
GCP_REGION=asia-southeast2

# === Firebase ===
FIREBASE_PROJECT_ID=your-project-id
GOOGLE_APPLICATION_CREDENTIALS=./service-account.json

# === Vertex AI ===
VERTEX_AI_MODEL=gemini-1.5-pro
VERTEX_AI_EMBEDDING_MODEL=text-embedding-004
VERTEX_AI_ENDPOINT_ID=
VERTEX_AI_INDEX_ENDPOINT=

# === Firestore ===
FIRESTORE_COLLECTION_USERS=users
FIRESTORE_COLLECTION_SESSIONS=sessions
FIRESTORE_COLLECTION_DOCUMENTS=documents

# === Cloud Storage ===
GCS_BUCKET_NAME=kb-official
GCS_BUCKET_PATH=documents/

# === Document AI ===
DOCUMENT_AI_PROCESSOR_ID=your-processor-id
DOCUMENT_AI_LOCATION=us

# === RAG Config ===
RAG_TOP_K=8
RAG_SIMILARITY_THRESHOLD=0.75
RAG_CHUNK_SIZE=600
RAG_CHUNK_OVERLAP=100
RAG_MAX_TOKENS=400

# === Security ===
ADMIN_API_KEY=your-secret-key-here

# === Frontend URL ===
FRONTEND_URL=http://localhost:3000
```

### 📝 Frontend .env.example (Already in repo):

`frontend/.env.example`:
```env
# Backend API URL
VITE_API_BASE_URL=http://localhost:8080

# Firebase Configuration
# Get from Firebase Console > Project Settings > General
VITE_FIREBASE_API_KEY=your_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your-app.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abc123

# Production URL (for deployment)
# VITE_API_BASE_URL=https://your-cloud-run-service.run.app
```

### 🚀 Usage for New Developer:

**When cloning repo:**
```bash
# Backend
cd backend
cp .env.example .env
# Edit .env with real values
code .env

# Frontend
cd frontend
cp .env.example .env
# Edit .env with Firebase config
code .env
```

### ✅ Checklist: .env vs .env.example

| File | Commit to Git? | Contains Real Secrets? | Purpose |
|------|---------------|------------------------|---------|
| `.env` | ❌ NO | ✅ YES (real API keys) | Used by app at runtime |
| `.env.example` | ✅ YES | ❌ NO (placeholders only) | Template for setup |

### 🔐 Security Tips:

**In .env.example:**
- ❌ Never put real API keys
- ❌ Never put real service account emails
- ❌ Never put real Firebase config
- ✅ Use placeholder values: `your-api-key-here`
- ✅ Add comments explaining where to get real values

**In .env:**
- ✅ Put real credentials here
- ❌ Never commit to Git (check `.gitignore`)
- ✅ Store securely (encrypted disk, 1Password, etc.)

---

## 4.4 Branching Strategy (untuk Tim)

### 🌳 Branch Model for Team Development:

**Main branches:**
```
main (or master)
  ↑
  └── develop
       ↑
       ├── feature/voice-mode
       ├── feature/pdf-export
       └── bugfix/auth-error
```

### 📋 Branch Naming Convention:

| Branch Type | Prefix | Example |
|------------|--------|---------|
| New feature | `feature/` | `feature/voice-mode` |
| Bug fix | `bugfix/` or `fix/` | `bugfix/login-error` |
| Hotfix (urgent) | `hotfix/` | `hotfix/security-patch` |
| Experimental | `experiment/` | `experiment/llama-integration` |
| Release | `release/` | `release/v1.0.0` |

### 🚀 Feature Development Workflow:

#### Step 1: Create Feature Branch

```bash
# Make sure you're on develop
git checkout develop
git pull origin develop

# Create feature branch
git checkout -b feature/voice-mode

# Verify current branch
git branch
# * feature/voice-mode
#   develop
#   main
```

#### Step 2: Work on Feature

```bash
# Make changes to code
code backend/src/routes/voiceRoutes.js

# Add files
git add backend/src/routes/voiceRoutes.js
git add backend/src/services/voiceService.js

# Commit with descriptive message
git commit -m "feat(voice): add voice mode for chat interface

- Add voiceRoutes.js for voice endpoints
- Implement speech-to-text with Vertex AI
- Add text-to-speech response generation

Resolves #42"
```

#### Step 3: Push Feature Branch

```bash
# Push to GitHub
git push origin feature/voice-mode
```

#### Step 4: Create Pull Request (PR)

1. Go to GitHub repo
2. Click **Pull requests** tab
3. Click **New pull request**
4. Base: `develop` ← Compare: `feature/voice-mode`
5. Fill in PR template:
   ```markdown
   ## Description
   Adds voice mode for chat interface using Vertex AI speech APIs.
   
   ## Changes
   - [x] Voice input (speech-to-text)
   - [x] Voice output (text-to-speech)
   - [x] Voice mode toggle UI
   - [x] Unit tests for voice services
   
   ## Testing
   - Tested on Chrome, Firefox
   - Microphone permission handling works
   - Voice quality acceptable
   
   ## Screenshots
   [Add screenshot of voice mode UI]
   
   ## Related Issues
   Closes #42
   ```
6. Click **Create pull request**

#### Step 5: Code Review & Merge

**Reviewers check:**
- Code quality
- Tests passing
- No merge conflicts
- Follows coding standards

**After approval:**
```bash
# On GitHub, click "Merge pull request"
# Select merge method: "Squash and merge" (recommended)
# Confirm merge

# Locally, update develop
git checkout develop
git pull origin develop

# Delete feature branch (cleanup)
git branch -d feature/voice-mode
git push origin --delete feature/voice-mode
```

### 🔄 Git Workflow Summary:

```bash
# Start new feature
git checkout develop
git pull origin develop
git checkout -b feature/new-feature

# Work & commit
git add .
git commit -m "feat: description"

# Push & create PR
git push origin feature/new-feature
# Create PR on GitHub

# After merge, cleanup
git checkout develop
git pull origin develop
git branch -d feature/new-feature
```

### 📝 Commit Message Convention:

Use conventional commits format:

**Format:**
```
<type>(<scope>): <subject>

<body>

<footer>
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, no logic change)
- `refactor`: Code refactoring
- `test`: Adding tests
- `chore`: Build process, dependencies

**Examples:**
```bash
git commit -m "feat(auth): add Google OAuth login"
git commit -m "fix(chat): resolve message duplication issue"
git commit -m "docs: update README with deployment steps"
git commit -m "refactor(api): simplify RAG query logic"
```

---

## 4.5 .gitignore Cheat Sheet

### ✅ Files yang HARUS di-commit:

**Source Code:**
- `src/` folder (all files)
- `public/` folder (static assets)
- `components/` folder

**Config Files:**
- `package.json` ✅
- `package-lock.json` ✅ (or `yarn.lock`)
- `vite.config.js` ✅
- `tailwind.config.js` ✅
- `postcss.config.js` ✅
- `.eslintrc.js` ✅
- `.prettierrc` ✅

**Documentation:**
- `README.md` ✅
- `CONTRIBUTING.md` ✅
- `LICENSE` ✅
- `.env.example` ✅

**Git Files:**
- `.gitignore` ✅

### ❌ Files yang TIDAK boleh di-commit:

**Dependencies (auto-generated):**
- `node_modules/` ❌
- `vendor/` ❌

**Environment Variables (secrets):**
- `.env` ❌
- `.env.local` ❌
- `.env.development.local` ❌
- `.env.production.local` ❌

**Build Output (auto-generated):**
- `dist/` ❌
- `build/` ❌
- `.vite/` ❌
- `.next/` ❌

**Credentials (secrets):**
- `service-account.json` ❌
- `serviceAccountKey.json` ❌
- `*.pem` ❌
- `*.key` ❌
- Any file with "secret", "credential", "password" in name ❌

**Logs:**
- `*.log` ❌
- `logs/` folder ❌
- `npm-debug.log*` ❌

**OS Files:**
- `.DS_Store` ❌ (Mac)
- `Thumbs.db` ❌ (Windows)
- `desktop.ini` ❌ (Windows)

**IDE Files:**
- `.vscode/` ❌ (unless team shares settings)
- `.idea/` ❌
- `*.swp`, `*.swo` ❌ (Vim)

### 📝 Complete .gitignore Templates:

**Root .gitignore:**
```gitignore
# OS
.DS_Store
.DS_Store?
._*
.Spotlight-V100
.Trashes
ehthumbs.db
Thumbs.db
desktop.ini

# IDE
.vscode/
.idea/
*.swp
*.swo
*~
.project
.classpath
.settings/

# Logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
lerna-debug.log*
```

**Backend .gitignore:**
```gitignore
# Dependencies
node_modules/

# Environment
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Service Account Keys (CRITICAL!)
service-account.json
serviceAccountKey.json
*.json.key
*-key.json
credentials.json

# Logs
logs/
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
!logs/.gitkeep

# Testing
coverage/
.nyc_output/

# IDE
.vscode/
.idea/

# OS
.DS_Store
```

**Frontend .gitignore:**
```gitignore
# Dependencies
node_modules/

# Environment
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Build
dist/
build/
.vite/
.cache/

# Logs
*.log
npm-debug.log*
yarn-debug.log*

# IDE
.vscode/
.idea/

# OS
.DS_Store

# Testing
coverage/

# Misc
.eslintcache
```

---

## 4.6 Emergency: Accidentally Committed Secrets

### 🚨 Scenario: Committed .env atau service-account.json

**You realize:**
```bash
git log
# commit abc123 "Add env file"  ← OH NO!
```

### 🔧 Solution Steps:

#### Step 1: Remove from Git (Keep Locally)

```bash
# Remove .env from Git tracking (but keep file locally)
git rm --cached backend/.env

# Remove service account (but keep locally)
git rm --cached backend/service-account.json

# Verify files still exist locally
ls backend/.env
ls backend/service-account.json
# Both should still show
```

#### Step 2: Update .gitignore

```bash
# Make sure .gitignore includes these files
echo ".env" >> backend/.gitignore
echo "service-account.json" >> backend/.gitignore

# Verify
cat backend/.gitignore
```

#### Step 3: Commit Removal

```bash
# Add .gitignore changes
git add backend/.gitignore

# Commit the removal
git commit -m "chore: remove sensitive files from Git

- Remove .env from tracking
- Remove service-account.json from tracking
- Update .gitignore to prevent future commits

IMPORTANT: These files contained secrets and have been rotated."
```

#### Step 4: Force Push (If Not Shared)

**⚠️ ONLY if repo is private and not shared yet:**
```bash
# Rewrite history to remove secrets completely
git filter-branch --force --index-filter \
  "git rm --cached --ignore-unmatch backend/.env backend/service-account.json" \
  --prune-empty --tag-name-filter cat -- --all

# Force push
git push --force origin main
```

**⚠️ If repo is shared:** Don't force push! See Step 5.

#### Step 5: Rotate Credentials (CRITICAL!)

**If secrets were pushed to public repo, assume they're compromised:**

**For Firebase API Key:**
1. Firebase Console → Project Settings → General
2. Scroll to "Your apps" → Web app
3. Click "⋮" → **Delete this app**
4. Create new app → Get new config
5. Update frontend `.env` dengan new config

**For Service Account:**
1. GCP Console → IAM & Admin → Service Accounts
2. Click service account email
3. Tab **KEYS**
4. Find old key → Click "⋮" → **Delete**
5. Click **ADD KEY** → **Create new key** → JSON
6. Download new `service-account.json`
7. Update backend dengan new file

**For Other Secrets:**
- `ADMIN_API_KEY`: Generate new dengan `openssl rand -hex 32`
- Database passwords: Rotate di database console
- Any other API keys: Regenerate from respective services

#### Step 6: Verify Secrets Not in History

```bash
# Search for secrets in Git history
git log --all --full-history -- backend/.env
# Should show only removal commits, not the actual file content

# Check current tracked files
git ls-files | grep -E '\.env|service-account'
# Should return empty
```

### 🛡️ Prevention Checklist:

**Before first commit:**
- [ ] Create `.gitignore` files (root, backend, frontend)
- [ ] Add `.env`, `service-account.json` to `.gitignore`
- [ ] Test with `git status` - secrets should NOT appear
- [ ] Review `git diff --staged` before committing

**Use pre-commit hooks:**

Create `.git/hooks/pre-commit`:
```bash
#!/bin/bash

# Check for common secret files
if git diff --cached --name-only | grep -E '\.env$|service-account\.json'; then
  echo "ERROR: Attempting to commit secret files!"
  echo "Files:"
  git diff --cached --name-only | grep -E '\.env$|service-account\.json'
  exit 1
fi

# Check for API keys in code
if git diff --cached | grep -E 'AIza[0-9A-Za-z_-]{35}'; then
  echo "ERROR: Firebase API key detected in code!"
  exit 1
fi

exit 0
```

Make executable:
```bash
chmod +x .git/hooks/pre-commit
```

### 📋 What to Do If Secrets Leaked:

**Immediate actions:**
1. ✅ Rotate ALL credentials (assume compromised)
2. ✅ Remove from Git history (force push if not shared)
3. ✅ Update `.gitignore` to prevent recurrence
4. ✅ Notify team if repo was shared
5. ✅ Monitor GCP billing for unexpected usage
6. ✅ Review GCP audit logs for unauthorized access

**Long-term prevention:**
1. ✅ Use pre-commit hooks
2. ✅ Use secret scanning tools (GitHub Advanced Security)
3. ✅ Educate team on security practices
4. ✅ Regular security audits

---

## 📦 Summary Checklist

### ✅ GCP Setup Complete:
- [ ] GCP Project created
- [ ] All APIs enabled (Vertex AI, Firestore, Storage, Document AI, Cloud Run)
- [ ] Service Account created dengan correct roles
- [ ] service-account.json downloaded & in backend/
- [ ] Firestore database created (Native mode)
- [ ] Cloud Storage bucket created
- [ ] Document AI processor created
- [ ] All IDs copied to `.env`

### ✅ Backend Setup Complete:
- [ ] `npm install` success
- [ ] `service-account.json` in place
- [ ] `.env` file created & filled
- [ ] Backend starts without errors
- [ ] Health check returns 200 OK

### ✅ Frontend Setup Complete:
- [ ] `npm install` success
- [ ] Firebase project linked
- [ ] Google Auth enabled
- [ ] `.env` file created & filled
- [ ] Frontend starts without errors
- [ ] Can login with Google

### ✅ Knowledge Base Setup:
- [ ] Documents uploaded to GCS
- [ ] Ingestion script runs successfully
- [ ] Documents visible di Firestore
- [ ] RAG queries return relevant results

### ✅ Git Setup Complete:
- [ ] Repository structure correct
- [ ] `.gitignore` files in place
- [ ] Secrets NOT in Git
- [ ] Pushed to GitHub successfully
- [ ] `.env.example` files committed

---

## 🎓 What You Learned

**Cloud Infrastructure:**
- Google Cloud Platform setup & configuration
- IAM & Service Accounts
- Firestore NoSQL database
- Cloud Storage for file management
- Document AI for PDF processing
- Vertex AI for embeddings & LLM

**Backend Development:**
- Express.js REST API
- RAG (Retrieval-Augmented Generation) implementation
- Document ingestion pipeline
- Environment configuration
- Logging dengan Winston

**Frontend Development:**
- React 18 dengan Vite
- Firebase Authentication
- Tailwind CSS styling
- State management
- API integration

**DevOps & Git:**
- Git branching strategies
- .gitignore best practices
- Environment variable management
- Secret management
- Team collaboration workflow

**Security:**
- Service Account vs API Keys
- Secrets management
- CORS configuration
- Firebase security rules
- Credential rotation

---

## 🚀 Next Steps

**For Development:**
1. Add more documents ke knowledge base
2. Improve RAG retrieval accuracy
3. Add user feedback collection
4. Implement chat history UI
5. Add document upload via frontend

**For Deployment:**
1. Deploy backend ke Cloud Run
2. Deploy frontend ke Firebase Hosting
3. Setup custom domain
4. Configure production environment variables
5. Enable monitoring & logging

**For Learning:**
1. Study RAG patterns lebih dalam
2. Learn advanced Vertex AI features
3. Explore Matching Engine for scale
4. Optimize embeddings quality
5. Build evaluation pipeline

---

## 📚 Additional Resources

**Official Documentation:**
- Vertex AI: https://cloud.google.com/vertex-ai/docs
- Firestore: https://firebase.google.com/docs/firestore
- Document AI: https://cloud.google.com/document-ai/docs
- React: https://react.dev
- Vite: https://vitejs.dev

**Learning Resources:**
- RAG fundamentals: https://www.anthropic.com/research/retrieval-augmented-generation
- Prompt engineering: https://docs.anthropic.com/claude/docs/prompt-engineering
- Cloud Run deployment: https://cloud.google.com/run/docs/deploying

**Community:**
- KADA Digital Academy Slack/Discord
- Google Cloud Community: https://cloud.google.com/community
- Firebase Community: https://firebase.google.com/community

---

## ❓ FAQ

**Q: Apakah service-account.json aman di local?**
A: Relatif aman jika:
- ✅ Laptop kamu encrypted
- ✅ File permissions restrictive (`chmod 600`)
- ✅ Tidak shared via email/Slack
- ❌ Unsafe jika: Public laptop, shared computer, cloud storage

**Q: Berapa biaya running this project?**
A: For development (estimate):
- Vertex AI: Free tier 1000 queries/month
- Document AI: Free tier 1000 pages/month
- Firestore: Free tier 1GB storage
- Cloud Storage: Free tier 5GB
- **Total:** ~$0/month untuk MVP scale

Production scale (~1000 users):
- Vertex AI: ~$50-100/month
- Document AI: ~$10/month
- Firestore: ~$5/month
- Cloud Storage: ~$2/month
- Cloud Run: ~$10/month
- **Total:** ~$77-127/month

**Q: Bisa deploy tanpa credit card?**
A: GCP butuh credit card untuk verification, tapi ada $300 free credit untuk 90 hari. Tidak akan charged kecuali explicitly upgrade ke paid plan.

**Q: Kenapa region berbeda untuk Document AI?**
A: Document AI hanya available di limited regions (`us`, `eu`). Backend handle cross-region automatically. In future, Google may expand availability.

**Q: Apakah bisa pakai Anthropic Claude langsung instead of Vertex AI?**
A: Yes! Anthropic API bisa digunakan, tapi:
- Perlu separate API key
- Billing separate dari GCP
- Tidak terintegrasi dengan Matching Engine
- Vertex AI lebih cocok untuk fully-managed GCP stack

---

## 🙏 Credits

**Project:** Korea-Japan RAG Web Service  
**Academy:** KADA Digital Academy  
**Stack:** Express.js + React + Vertex AI + Firestore  
**Author:** [Your Name]  
**Last Updated:** October 26, 2025

---

**Good luck dengan project kamu! 🚀**

Jika ada pertanyaan, discuss dengan mentor atau check documentation links di atas.

Happy coding! 💻