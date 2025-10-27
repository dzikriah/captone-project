# Frontend - RAG LLM Web Application

Web application untuk layanan RAG (Retrieval-Augmented Generation) yang membantu warga Indonesia mempersiapkan diri bekerja di Korea dan Jepang.

## 🚀 Tech Stack

- **React 18** - UI library
- **Vite** - Build tool & dev server
- **Tailwind CSS** - Utility-first CSS framework
- **Firebase Auth** - Autentikasi Google
- **React Router** - Client-side routing
- **Context API** - State management

## 📁 Struktur Project

```
frontend/
├── src/
│   ├── components/           # Reusable UI components
│   │   ├── ChatMessage.jsx   # Bubble pesan user/bot
│   │   ├── ChatWindow.jsx    # Area chat utama
│   │   ├── InputBar.jsx      # Input pertanyaan
│   │   ├── Sidebar.jsx       # Navigasi session
│   │   ├── VoiceButton.jsx   # Placeholder voice mode
│   │   └── LanguageSelector.jsx  # Selector bahasa
│   │
│   ├── context/              # React Context untuk state management
│   │   ├── AuthContext.jsx   # State autentikasi
│   │   └── ChatContext.jsx   # State chat & messages
│   │
│   ├── hooks/                # Custom React hooks
│   │   └── useApi.js         # Hook untuk API calls
│   │
│   ├── pages/                # Page components
│   │   ├── LoginPage.jsx     # Halaman login
│   │   └── ChatPage.jsx      # Halaman chat utama
│   │
│   ├── services/             # External services integration
│   │   ├── apiClient.js      # HTTP client untuk backend API
│   │   └── firebaseConfig.js # Firebase configuration
│   │
│   ├── styles/               # CSS files
│   │   └── index.css         # Tailwind imports & custom styles
│   │
│   ├── App.jsx               # Root component
│   └── main.jsx              # Entry point
│
├── index.html                # HTML template
├── vite.config.js            # Vite configuration
├── tailwind.config.js        # Tailwind configuration
├── postcss.config.js         # PostCSS configuration
└── package.json              # Dependencies
```

## 🛠️ Setup & Installation

### Prerequisites

- Node.js 18+ dan npm
- Firebase project dengan Google Auth enabled
- Backend API sudah running (lihat backend README)

### Installation Steps

1. **Clone & Navigate**
   ```bash
   cd frontend
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Setup Environment Variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit file `.env` dan isi dengan nilai dari Firebase Console:
   ```env
   VITE_API_BASE_URL=http://localhost:8080/api
   VITE_FIREBASE_API_KEY=your_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your-app.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your-project-id
   VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
   VITE_FIREBASE_APP_ID=1:123456789:web:abc123
   ```

4. **Start Development Server**
   ```bash
   npm run dev
   ```
   
   App akan berjalan di `http://localhost:3000`

## 🔥 Firebase Setup

1. Buka [Firebase Console](https://console.firebase.google.com)
2. Buat project baru atau gunakan existing project
3. Aktifkan **Authentication > Google Sign-In**
4. Tambahkan domain `localhost:3000` ke authorized domains
5. Copy config dari **Project Settings > General > Your apps**
6. Paste ke file `.env`

## 📡 API Integration

Frontend berkomunikasi dengan backend melalui endpoint berikut:

| Endpoint | Method | Deskripsi |
|----------|--------|-----------|
| `/api/auth/google` | POST | Login dengan Google ID token |
| `/api/chat` | POST | Kirim pertanyaan ke RAG model |
| `/api/history` | GET | Ambil riwayat chat sessions |
| `/api/health` | GET | Health check |

## 🎨 Features

### ✅ Implemented
- [x] Google Login dengan Firebase Auth
- [x] Chat interface dengan bubble messages
- [x] Sidebar untuk navigasi session
- [x] Multi-language support (ID/EN/KO/JA)
- [x] Citations display (sumber dokumen)
- [x] Responsive design
- [x] Loading states & error handling
- [x] Auto-scroll chat window

### 🚧 Planned (Batch 3)
- [ ] Voice input (Speech-to-Text)
- [ ] Voice output (Text-to-Speech)
- [ ] Mobile sidebar toggle
- [ ] Dark mode
- [ ] Message search
- [ ] Export chat history

## 🧪 Build for Production

```bash
npm run build
```

Output akan ada di folder `dist/` dan siap untuk deploy.

## 📝 Key Concepts untuk Pembelajaran

### 1. **React Context API**
Context API adalah cara React untuk share state ke banyak komponen tanpa "props drilling" (passing props ke banyak level).

**Contoh:**
```jsx
// Tanpa Context (props drilling)
<App user={user}>
  <Header user={user}>
    <Profile user={user} />  // Props diteruskan 3 level
  </Header>
</App>

// Dengan Context
<AuthContext.Provider value={user}>
  <App>
    <Header>
      <Profile />  // Langsung akses user via useAuth()
    </Header>
  </App>
</AuthContext.Provider>
```

### 2. **Custom Hooks**
Custom hooks adalah cara untuk reuse logic di berbagai komponen.

**Benefit:**
- DRY (Don't Repeat Yourself)
- Easier testing
- Clean component code

### 3. **Component Composition**
Memecah UI menjadi komponen kecil yang reusable dan focused.

**Principle:**
- 1 komponen = 1 responsibility
- Props untuk konfigurasi
- Children untuk content

### 4. **Tailwind CSS**
Utility-first CSS framework yang menggunakan class untuk styling.

**Benefits:**
- Fast development
- Consistent design
- No CSS files needed
- Responsive by default

## 🔧 Troubleshooting

### Login tidak bekerja
- Pastikan Firebase config sudah benar
- Check console browser untuk error
- Pastikan backend running dan accessible

### API Error 401 (Unauthorized)
- Token expired atau invalid
- Logout dan login ulang
- Check backend logs

### Build gagal
- Clear cache: `rm -rf node_modules && npm install`
- Update dependencies: `npm update`

## 📚 Resources

- [React Documentation](https://react.dev)
- [Vite Guide](https://vitejs.dev)
- [Tailwind CSS Docs](https://tailwindcss.com)
- [Firebase Auth Docs](https://firebase.google.com/docs/auth)

## 👨‍💻 Development Tips

1. **Hot Reload**: Vite akan auto-reload saat ada perubahan code
2. **React DevTools**: Install extension untuk debugging
3. **Tailwind IntelliSense**: Install VS Code extension untuk autocomplete
4. **Console Logs**: Check browser console untuk error messages

---

**Next Steps:** Deploy ke Firebase Hosting (Prompt #6) 🚀
