# Cloud Monitoring Setup Guide

## 📊 Tujuan
Setup monitoring lengkap untuk RAG web service agar bisa:
- Melihat performa backend (CPU, memory, latency)
- Track error dan log secara real-time
- Mendapat alert otomatis saat ada masalah

---

## 🚀 Prerequisites

Pastikan sudah:
- ✅ Backend deployed di Cloud Run
- ✅ Frontend deployed di Firebase Hosting
- ✅ Punya akses ke GCP Console
- ✅ Cloud Monitoring API sudah diaktifkan

---

## 📋 Step 1: Aktifkan Cloud Monitoring API

```bash
# Dari terminal
gcloud services enable monitoring.googleapis.com
gcloud services enable logging.googleapis.com
gcloud services enable cloudtrace.googleapis.com
```

**Penjelasan:**
- `monitoring.googleapis.com` → untuk metrics (CPU, memory, dll)
- `logging.googleapis.com` → untuk log aplikasi
- `cloudtrace.googleapis.com` → untuk tracking request (opsional)

---

## 📊 Step 2: Buat Dashboard Monitoring

### Via GCP Console (Cara Manual):

1. **Buka Cloud Monitoring:**
   - Go to: https://console.cloud.google.com/monitoring
   - Klik "Dashboards" di sidebar kiri
   - Klik "Create Dashboard"

2. **Tambahkan Chart untuk Backend:**

   **Chart 1: CPU Utilization**
   - Klik "Add Chart"
   - Resource Type: `Cloud Run Revision`
   - Metric: `run.googleapis.com/container/cpu/utilizations`
   - Filter: `service_name = "rag-backend"`
   - Aggregator: `mean`
   - Klik "Save"

   **Chart 2: Memory Utilization**
   - Resource Type: `Cloud Run Revision`
   - Metric: `run.googleapis.com/container/memory/utilizations`
   - Filter: `service_name = "rag-backend"`

   **Chart 3: Request Count**
   - Resource Type: `Cloud Run Revision`
   - Metric: `run.googleapis.com/request_count`
   - Filter: `service_name = "rag-backend"`
   - Group by: `response_code_class`

   **Chart 4: Request Latency**
   - Resource Type: `Cloud Run Revision`
   - Metric: `run.googleapis.com/request_latencies`
   - Filter: `service_name = "rag-backend"`
   - Aggregator: `95th percentile` (P95)

3. **Save Dashboard:**
   - Beri nama: "RAG Backend Production"
   - Klik "Save Dashboard"

### Via gcloud CLI (Cara Otomatis):

```bash
# Create dashboard dari config file
gcloud monitoring dashboards create --config-from-file=dashboard-config.json
```

**File `dashboard-config.json`:**

```json
{
  "displayName": "RAG Backend Production",
  "dashboardFilters": [],
  "mosaicLayout": {
    "columns": 12,
    "tiles": [
      {
        "width": 6,
        "height": 4,
        "widget": {
          "title": "CPU Utilization",
          "xyChart": {
            "dataSets": [{
              "timeSeriesQuery": {
                "timeSeriesFilter": {
                  "filter": "resource.type=\"cloud_run_revision\" AND resource.labels.service_name=\"rag-backend\" AND metric.type=\"run.googleapis.com/container/cpu/utilizations\"",
                  "aggregation": {
                    "alignmentPeriod": "60s",
                    "perSeriesAligner": "ALIGN_MEAN"
                  }
                }
              }
            }]
          }
        }
      },
      {
        "xPos": 6,
        "width": 6,
        "height": 4,
        "widget": {
          "title": "Memory Utilization",
          "xyChart": {
            "dataSets": [{
              "timeSeriesQuery": {
                "timeSeriesFilter": {
                  "filter": "resource.type=\"cloud_run_revision\" AND resource.labels.service_name=\"rag-backend\" AND metric.type=\"run.googleapis.com/container/memory/utilizations\"",
                  "aggregation": {
                    "alignmentPeriod": "60s",
                    "perSeriesAligner": "ALIGN_MEAN"
                  }
                }
              }
            }]
          }
        }
      }
    ]
  }
}
```

---

## 🔍 Step 3: Setup Cloud Logging

Cloud Logging otomatis capture log dari Cloud Run. Untuk melihat log:

### Via GCP Console:

1. Go to: https://console.cloud.google.com/logs
2. Di "Resource", pilih "Cloud Run Revision"
3. Filter by service: `rag-backend`
4. Bisa filter by severity: `ERROR`, `WARNING`, `INFO`

### Query Log Spesifik:

```
resource.type="cloud_run_revision"
resource.labels.service_name="rag-backend"
severity>=ERROR
```

**Penjelasan:**
- `severity>=ERROR` → hanya tampilkan error dan critical log
- Bisa tambahkan time range: "Last 1 hour", "Last 24 hours", dll

### Struktur Log yang Baik di Backend:

Di kode backend kamu, gunakan structured logging:

```javascript
// Contoh di backend/src/utils/logger.js
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(), // Format JSON agar mudah di-parse
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

// Usage
logger.info('User query processed', {
  userId: 'user123',
  query: 'example query',
  responseTime: 234
});

logger.error('RAG query failed', {
  error: error.message,
  stack: error.stack
});
```

---

## 📧 Step 4: Setup Log-Based Metrics

Buat custom metric dari log untuk tracking:

```bash
gcloud logging metrics create error_count \
  --description="Count of error logs in backend" \
  --log-filter='resource.type="cloud_run_revision" AND
                resource.labels.service_name="rag-backend" AND
                severity>=ERROR'
```

**Penjelasan:**
- `error_count` → nama metric custom
- Filter hanya menghitung log dengan severity ERROR ke atas
- Metric ini bisa dipakai untuk alert (lihat alert_policies.json)

---

## 🎯 Step 5: Monitor Frontend (Firebase Hosting)

Firebase Hosting punya built-in analytics:

1. Go to: https://console.firebase.google.com
2. Pilih project kamu
3. Klik "Hosting" di sidebar
4. Lihat tab "Usage" untuk:
   - Total requests
   - Bandwidth usage
   - Hosting geography

Untuk monitoring lebih detail, integrasikan **Google Analytics** di frontend:

```javascript
// frontend/src/main.jsx
import { initializeApp } from 'firebase/app';
import { getAnalytics } from 'firebase/analytics';

const firebaseConfig = { /* config kamu */ };
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// Track custom events
import { logEvent } from 'firebase/analytics';
logEvent(analytics, 'query_submitted', {
  query_length: query.length
});
```

---

## 📈 Step 6: Setup Uptime Checks

Buat uptime check untuk memastikan service selalu hidup:

```bash
gcloud monitoring uptime create rag-backend-uptime \
  --display-name="RAG Backend Health Check" \
  --resource-type=uptime-url \
  --monitored-resource='{"type":"uptime-url"}' \
  --http-check='{"path":"/health","port":443,"use_ssl":true}' \
  --period=60 \
  --timeout=10s \
  --hostname=YOUR_CLOUD_RUN_URL.run.app
```

**Penjelasan:**
- Check endpoint `/health` setiap 60 detik
- Timeout 10 detik
- Akan trigger alert jika 3x berturut-turut fail

---

## 🔔 Step 7: Integrasi Notification Channels

Agar alert bisa kirim notifikasi, setup channel:

### Email Notification:

```bash
gcloud alpha monitoring channels create \
  --display-name="Admin Email" \
  --type=email \
  --channel-labels=email_address=admin@example.com
```

### Slack Notification (Advanced):

1. Buat Slack Incoming Webhook di workspace kamu
2. Dapatkan webhook URL
3. Create notification channel:

```bash
gcloud alpha monitoring channels create \
  --display-name="Slack Alerts" \
  --type=slack \
  --channel-labels=url=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
```

---

## 🎓 Tips Best Practices

1. **Set Retention Policy:**
   ```bash
   # Log disimpan 30 hari (default)
   gcloud logging buckets update _Default \
     --location=global \
     --retention-days=30
   ```

2. **Monitor Costs:**
   - Check billing di: https://console.cloud.google.com/billing
   - Set budget alerts agar tidak over budget

3. **Regular Review:**
   - Review dashboard setiap minggu
   - Adjust alert threshold jika banyak false positive

4. **Export Log untuk Analisis:**
   ```bash
   gcloud logging sinks create my-export-sink \
     storage.googleapis.com/YOUR_BUCKET \
     --log-filter='resource.type="cloud_run_revision"'
   ```

---

## 🔧 Troubleshooting

**Problem:** Dashboard tidak muncul data
- **Solution:** Tunggu 5-10 menit setelah deploy pertama kali. Data metrics perlu waktu untuk mulai muncul.

**Problem:** Log tidak ada di Cloud Logging
- **Solution:** Pastikan:
  - Cloud Logging API sudah enable
  - Service account Cloud Run punya permission `roles/logging.logWriter`

**Problem:** Alert tidak terkirim
- **Solution:** 
  - Cek notification channel sudah terverifikasi
  - Test channel dengan "Send Test Notification"

---

## 📚 Resources Tambahan

- [Cloud Monitoring Docs](https://cloud.google.com/monitoring/docs)
- [Cloud Run Metrics](https://cloud.google.com/run/docs/monitoring)
- [Firebase Performance Monitoring](https://firebase.google.com/docs/perf-mon)

---

**✅ Selesai!** Dashboard monitoring dan logging kamu sudah siap digunakan untuk production.
