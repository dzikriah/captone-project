# Error Reporting Setup Guide

## 🎯 Tujuan
Setup Error Reporting untuk menangkap dan track semua error di aplikasi secara otomatis, dengan grouping cerdas dan stack trace detail.

---

## 📦 Apa itu Error Reporting?

Error Reporting adalah service GCP yang:
- **Otomatis menangkap** semua unhandled exceptions
- **Group error** yang sama jadi satu (misal: same stack trace)
- **Kirim notifikasi** saat ada error baru atau error yang sering muncul
- **Tampilkan stack trace** lengkap untuk debugging

---

## 🚀 Setup Backend (Node.js/Express)

### Step 1: Install Package

```bash
cd backend
npm install @google-cloud/error-reporting
```

**Penjelasan:**
- Package official dari Google untuk integrasi Error Reporting
- Otomatis kirim error ke GCP dengan context lengkap

### Step 2: Setup Error Reporting Client

Buat file `backend/src/utils/errorReporting.js`:

```javascript
import { ErrorReporting } from '@google-cloud/error-reporting';

// Initialize Error Reporting client
const errors = new ErrorReporting({
  projectId: process.env.PROJECT_ID,
  reportMode: 'production', // atau 'always' untuk dev juga
  serviceContext: {
    service: 'rag-backend',
    version: process.env.npm_package_version || '1.0.0'
  }
});

/**
 * Report error ke Google Error Reporting
 * @param {Error} error - Error object yang mau dilaporkan
 * @param {Object} context - Additional context (user, request, dll)
 */
export function reportError(error, context = {}) {
  // Log error ke console juga untuk development
  console.error('Error occurred:', {
    message: error.message,
    stack: error.stack,
    context
  });

  // Skip reporting di development (opsional)
  if (process.env.NODE_ENV !== 'production') {
    return;
  }

  // Report ke GCP Error Reporting
  errors.report(error, context);
}

/**
 * Express middleware untuk catch unhandled errors
 */
export function errorReportingMiddleware(err, req, res, next) {
  // Build context dari request
  const context = {
    httpRequest: {
      method: req.method,
      url: req.originalUrl,
      userAgent: req.get('user-agent'),
      referrer: req.get('referrer'),
      statusCode: res.statusCode,
      remoteIp: req.ip
    },
    user: req.user?.id || 'anonymous' // jika ada auth
  };

  // Report error
  reportError(err, context);

  // Kirim response ke client
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'production' 
      ? 'Something went wrong' 
      : err.message
  });
}

export default errors;
```

### Step 3: Integrasi ke Express App

Di `backend/src/app.js` atau `backend/src/index.js`:

```javascript
import express from 'express';
import { errorReportingMiddleware, reportError } from './utils/errorReporting.js';

const app = express();

// ... route definitions ...

// Route contoh dengan manual error reporting
app.post('/api/query', async (req, res) => {
  try {
    const result = await processQuery(req.body.query);
    res.json(result);
  } catch (error) {
    // Manual report dengan context spesifik
    reportError(error, {
      query: req.body.query,
      userId: req.user?.id
    });
    
    res.status(500).json({ error: 'Query processing failed' });
  }
});

// Global error handler (harus di paling akhir)
app.use(errorReportingMiddleware);

// Catch unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  const error = new Error(`Unhandled Rejection: ${reason}`);
  reportError(error, {
    type: 'unhandledRejection',
    reason: reason
  });
});

// Catch uncaught exceptions
process.on('uncaughtException', (error) => {
  reportError(error, {
    type: 'uncaughtException'
  });
  
  // Graceful shutdown
  process.exit(1);
});

export default app;
```

**Penjelasan:**
- `errorReportingMiddleware` → catch semua error yang tidak di-handle di route
- Manual `reportError()` → untuk error yang mau ditambahkan context spesifik
- `unhandledRejection` & `uncaughtException` → catch error yang lolos dari try-catch

### Step 4: Environment Variables

Tambahkan di `.env` atau Cloud Run environment:

```bash
PROJECT_ID=your-gcp-project-id
NODE_ENV=production
```

Deploy ke Cloud Run dengan env vars:

```bash
gcloud run deploy rag-backend \
  --set-env-vars PROJECT_ID=your-project-id \
  --set-env-vars NODE_ENV=production
```

---

## 🌐 Setup Frontend (React/Vite)

### Step 1: Install Package

```bash
cd frontend
npm install @google-cloud/error-reporting
```

### Step 2: Setup Error Boundary

Buat `frontend/src/components/ErrorBoundary.jsx`:

```javascript
import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // Log error ke console
    console.error('React Error Boundary caught:', error, errorInfo);

    // Report ke backend (yang akan forward ke Error Reporting)
    this.reportErrorToBackend(error, errorInfo);
  }

  async reportErrorToBackend(error, errorInfo) {
    try {
      await fetch(`${import.meta.env.VITE_API_URL}/api/report-error`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: error.message,
          stack: error.stack,
          componentStack: errorInfo.componentStack,
          type: 'react-error-boundary'
        })
      });
    } catch (e) {
      console.error('Failed to report error:', e);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-container">
          <h1>Oops! Something went wrong</h1>
          <p>We've been notified and are working on a fix.</p>
          <button onClick={() => window.location.reload()}>
            Reload Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
```

### Step 3: Wrap App dengan Error Boundary

Di `frontend/src/main.jsx`:

```javascript
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
```

### Step 4: Backend Endpoint untuk Error Reporting

Tambahkan di backend `backend/src/routes/errorRoutes.js`:

```javascript
import express from 'express';
import { reportError } from '../utils/errorReporting.js';

const router = express.Router();

// Endpoint untuk frontend report error
router.post('/api/report-error', (req, res) => {
  const { message, stack, componentStack, type } = req.body;

  // Create error object dari frontend data
  const error = new Error(message);
  error.stack = stack;

  // Report dengan context frontend
  reportError(error, {
    type: type || 'frontend-error',
    componentStack,
    userAgent: req.get('user-agent'),
    url: req.get('referrer')
  });

  res.json({ success: true });
});

export default router;
```

Register route di `backend/src/app.js`:

```javascript
import errorRoutes from './routes/errorRoutes.js';
app.use(errorRoutes);
```

---

## 📊 Cara Menggunakan Error Reporting Console

### Akses Dashboard:

1. Go to: https://console.cloud.google.com/errors
2. Pilih project kamu
3. Pilih "rag-backend" di service filter

### Fitur Dashboard:

**1. Error List:**
- Tampilkan semua error yang ter-group
- Sort by: frequency, first seen, last seen
- Filter by: time range, status (open/resolved)

**2. Error Detail:**
- Klik error tertentu untuk lihat:
  - Full stack trace
  - Request details (method, URL, user agent)
  - Occurrences over time (graph)
  - Affected users/requests

**3. Actions:**
- **Mark as Resolved** → error sudah fixed
- **Mute** → ignore error tertentu (misal: expected error)
- **Create Issue** → link ke GitHub Issues (opsional)

---

## 🔔 Setup Error Notifications

### Via Email:

Error Reporting bisa kirim email otomatis:

1. Go to: https://console.cloud.google.com/errors/settings
2. Enable "Email notifications"
3. Masukkan email admin
4. Pilih frequency: "On new error" atau "Daily digest"

### Via Cloud Monitoring Alert:

Buat alert policy untuk error spike (sudah ada di `alert_policies.json`):

```json
{
  "displayName": "Log-Based Error Spike",
  "conditions": [{
    "conditionThreshold": {
      "filter": "severity>=ERROR",
      "comparison": "COMPARISON_GT",
      "thresholdValue": 20
    }
  }]
}
```

---

## 🎓 Best Practices

### 1. Structured Error Messages

```javascript
// ❌ Bad: Generic error
throw new Error('Failed');

// ✅ Good: Descriptive error
throw new Error('RAG query failed: Vertex AI timeout after 30s');
```

### 2. Add Context

```javascript
try {
  await queryRAG(userQuery);
} catch (error) {
  reportError(error, {
    query: userQuery,
    userId: user.id,
    timestamp: new Date().toISOString(),
    corpusName: 'my-corpus'
  });
}
```

### 3. Error Classification

```javascript
class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
    this.statusCode = 400;
  }
}

class ExternalAPIError extends Error {
  constructor(message, service) {
    super(message);
    this.name = 'ExternalAPIError';
    this.service = service;
    this.statusCode = 502;
  }
}
```

### 4. Don't Report Expected Errors

```javascript
// Jangan report error yang memang expected
if (!user) {
  return res.status(404).json({ error: 'User not found' });
}

// Report hanya unexpected errors
try {
  await criticalOperation();
} catch (error) {
  reportError(error); // Ini unexpected, harus dilaporkan
}
```

---

## 🔧 Troubleshooting

**Problem:** Error tidak muncul di console
- **Solution:** 
  - Pastikan Error Reporting API sudah enabled
  - Cek service account punya permission `roles/errorreporting.writer`
  - Tunggu 1-2 menit, ada delay

**Problem:** Terlalu banyak duplicate errors
- **Solution:**
  - Error Reporting otomatis group errors yang sama
  - Jika masih terlalu banyak, mark as resolved atau mute

**Problem:** Frontend error tidak ter-report
- **Solution:**
  - Pastikan backend endpoint `/api/report-error` bisa diakses
  - Cek CORS settings
  - Lihat network tab di browser DevTools

---

## 📚 Advanced: Custom Error Grouping

Secara default, Error Reporting group by stack trace. Untuk custom grouping:

```javascript
reportError(error, {
  '@type': 'type.googleapis.com/google.devtools.clouderrorreporting.v1beta1.ReportedErrorEvent',
  context: {
    reportLocation: {
      filePath: 'src/services/ragService.js',
      lineNumber: 42,
      functionName: 'queryRAG'
    }
  }
});
```

---

## 🎯 Monitoring Error Trends

Query error trends menggunakan Cloud Logging:

```sql
resource.type="cloud_run_revision"
resource.labels.service_name="rag-backend"
severity>=ERROR
| stats count() by severity, timeWindow(1h)
```

---

**✅ Selesai!** Error Reporting kamu sudah fully configured. Semua error akan otomatis ter-capture dengan detail lengkap.
