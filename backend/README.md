# Korea-Japan RAG Backend Service

Backend API untuk web service RAG (Retrieval-Augmented Generation) berbasis **ERN stack + Google Cloud Platform**, yang membantu warga negara Indonesia mempersiapkan diri bekerja di Korea & Jepang.

## 📋 Deskripsi Proyek

Web service ini seperti ChatGPT, namun jawaban diambil dari **dokumen resmi** (Kemenaker, HRD Korea, HRD Jepang) melalui pipeline RAG dengan strict grounding untuk mencegah halusinasi.

---

## 🏗️ Arsitektur & Tech Stack

| Komponen | Teknologi |
|----------|-----------|
| **Framework** | Express.js (Node.js) |
| **Cloud Platform** | Google Cloud Platform |
| **LLM** | Vertex AI (Gemini 1.5 Pro) |
| **Embedding** | Vertex AI (text-embedding-004) |
| **Vector Store** | Vertex AI Matching Engine |
| **PDF Extraction** | Google Document AI |
| **Database** | Firestore |
| **Storage** | Google Cloud Storage |
| **Auth** | Firebase Auth (Google OAuth 2.0) |
| **Logging** | Winston + Morgan |

---

## 📁 Project Setup & Folder Structure

### Folder Structure

```
backend/
├── src/
│   ├── config/                    # Configuration Layer
│   │   ├── env.js                 # Environment variables
│   │   ├── firebaseAdmin.js       # Firebase Admin SDK
│   │   └── logger.js              # Winston logger
│   │
│   ├── routes/                    # HTTP Route Handlers
│   │   ├── authRoutes.js          # Authentication endpoints
│   │   ├── chatRoutes.js          # RAG chat endpoint
│   │   ├── healthRoutes.js        # Health check
│   │   └── historyRoutes.js       # Chat history
│   │
│   ├── services/                  # Business Logic Layer
│   │   ├── ingestion.js           # Document ingestion pipeline
│   │   ├── matchingEngine.js      # Vector search operations
│   │   ├── textCleaner.js         # PDF text cleaning
│   │   ├── vertexClient.js        # Vertex AI client
│   │   └── vertexRAG.js           # RAG core logic
│   │
│   ├── utils/                     # Utility Functions
│   │   └── firestore.js           # Firestore CRUD operations
│   │
│   └── app.js                     # Express server entry point
│
├── logs/                          # Log files (auto-generated)
├── .env.example                   # Environment template
├── .gitignore
├── package.json
└── README.md
```

### Peran Setiap Layer

| Layer | Fungsi | File Utama |
|-------|--------|------------|
| **Config** | Konfigurasi aplikasi, logging, Firebase Admin | `env.js`, `logger.js`, `firebaseAdmin.js` |
| **Routes** | HTTP endpoint handlers, request validation | `authRoutes.js`, `chatRoutes.js`, dll |
| **Services** | Business logic, external API integration | `vertexRAG.js`, `ingestion.js`, dll |
| **Utils** | Helper functions, database operations | `firestore.js` |

---

## 🚀 Installation & Setup

### Prerequisites

1. **Node.js** >= 18.x
2. **GCP Account** dengan free trial credit
3. **Firebase Project** sudah dibuat
4. **Service Account Key** (JSON) untuk GCP

### Installation Steps

1. **Clone dan install dependencies:**

```bash
cd backend
npm install
```

2. **Setup environment variables:**

```bash
cp .env.example .env
```

Edit `.env` dengan konfigurasi GCP Anda.

3. **Download Service Account Key:**

- Buka Firebase Console → Project Settings → Service Accounts
- Generate new private key
- Simpan sebagai `service-account.json` di root folder

4. **Run development server:**

```bash
npm run dev
```

Server akan berjalan di `http://localhost:8080`

5. **Test healthcheck:**

```bash
curl http://localhost:8080/health
```

---

## 📡 API Endpoints

### Health Check
```http
GET /health
```

### Authentication
```http
POST /auth/login
Authorization: Bearer <firebase-id-token>
```

### Chat RAG
```http
POST /chat
Authorization: Bearer <firebase-id-token>
Content-Type: application/json

{
  "query": "Apa syarat bekerja di Korea?",
  "sessionId": "optional-session-id"
}
```

### Chat History
```http
GET /history/sessions
Authorization: Bearer <firebase-id-token>
```

---

## 🔧 Configuration

### Environment Variables

Lihat `.env.example` untuk daftar lengkap variabel yang diperlukan.

**Variabel wajib:**
- `PROJECT_ID` - GCP Project ID
- `LOCATION` - GCP Region (contoh: us-central1)
- `FIREBASE_PROJECT_ID` - Firebase Project ID
- `GOOGLE_APPLICATION_CREDENTIALS` - Path ke service account key

### RAG Parameters

| Parameter | Default | Deskripsi |
|-----------|---------|-----------|
| `RAG_TOP_K` | 8 | Jumlah dokumen yang di-retrieve |
| `RAG_SIMILARITY_THRESHOLD` | 0.75 | Threshold cosine similarity |
| `RAG_CHUNK_SIZE` | 600 | Ukuran chunk (token) |
| `RAG_CHUNK_OVERLAP` | 100 | Overlap antar chunk |

---

## 📊 Logging

Project menggunakan **Winston** untuk production-grade logging:

- **Console**: Colored output untuk development
- **File**: Log tersimpan di folder `logs/`
  - `error.log` - Error logs
  - `combined.log` - All logs
  - `exceptions.log` - Uncaught exceptions
  - `rejections.log` - Unhandled promise rejections

**Morgan middleware** mencatat semua HTTP requests.

---

## 🔒 Security

### Authentication Flow

1. User login dengan Google di frontend
2. Frontend dapat Firebase ID Token
3. Kirim token ke backend via `Authorization: Bearer <token>`
4. Backend verifikasi token dengan Firebase Admin SDK
5. Token valid → akses endpoint dilanjutkan

### Error Handling

- Semua functions menggunakan `try/catch` blocks
- Error logging dengan Winston (stack trace included)
- Structured error responses untuk frontend

---

## 🧪 Testing

### Manual Testing

```bash
# Health check
curl http://localhost:8080/health

# Test dengan valid token (dapatkan dari Firebase)
curl -X POST http://localhost:8080/auth/login \
  -H "Authorization: Bearer YOUR_FIREBASE_TOKEN"
```

---

## 📚 Dependencies

### Production (13 packages)

- `express` - Web framework
- `cors` - CORS middleware
- `helmet` - Security headers
- `morgan` - HTTP request logger
- `winston` - Application logger
- `dotenv` - Environment variables
- `firebase-admin` - Firebase Admin SDK
- `@google-cloud/vertexai` - Vertex AI SDK
- `@google-cloud/firestore` - Firestore SDK
- `@google-cloud/storage` - Cloud Storage SDK
- `@google-cloud/documentai` - Document AI SDK
- `@google-cloud/aiplatform` - AI Platform SDK
- `uuid` - UUID generator
- `axios` - HTTP client

### Development (1 package)

- `nodemon` - Auto-reload development server

---

## 📝 TODO

- [ ] Implementasi trigger otomatis ingestion via Cloud Storage event
- [ ] Implementasi multi-turn conversation context
- [ ] Health check ke dependencies (Firestore, Vertex AI)
- [ ] Unit tests untuk services layer
- [ ] API documentation dengan Swagger/OpenAPI

---

## 👨‍💻 Author

**KADA Digital Academy**  
Web Development Project - RAG Service

---

## 📄 License

MIT License

