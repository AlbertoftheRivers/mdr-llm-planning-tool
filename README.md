# MDR Regulatory Planning Assistant

> **AI-Assisted Regulatory Planning: A Large Language Model Approach to Medical Device Development**

A full-stack web application that assists medical device developers with EU MDR (Medical Device Regulation) regulatory planning. This research prototype uses AI/LLM capabilities to suggest risk classifications, identify relevant regulatory areas, and generate structured documentation checklists.

## ⚠️ Important Disclaimer

**This is a RESEARCH PROTOTYPE for academic and educational purposes only.**

- This tool does NOT constitute legal or regulatory advice
- Suggestions may be incomplete, outdated, or incorrect
- Always consult qualified regulatory affairs professionals
- Final decisions must be made by competent regulatory experts
- Verify all information against official regulatory texts (EU MDR 2017/745, IVDR 2017/746, AI Act)

---

## 🚀 Quick Start with Docker

The easiest way to run the application is using Docker Compose:

```bash
# Clone or download the project
cd MDR_LLM

# Build and start all services
docker-compose up --build

# Access the application
# Frontend: http://localhost
# Backend API: http://localhost:3001
```

To stop the services:

```bash
docker-compose down
```

---

## 🛠️ Development Setup

### Prerequisites

- Node.js 18+ 
- npm or yarn
- (Optional) Docker and Docker Compose

### Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Start development server (with hot reload)
npm run dev

# Or build and run production
npm run build
npm start
```

The backend API will be available at `http://localhost:3001`.

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev

# Or build for production
npm run build
npm run preview
```

The frontend will be available at `http://localhost:5173` (development) or `http://localhost:4173` (preview).

---

## 📁 Project Structure

```
MDR_LLM/
├── docker-compose.yml          # Docker orchestration
├── README.md                   # This file
│
├── backend/                    # Node.js + TypeScript API
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts            # Express server entry point
│       ├── models/
│       │   └── types.ts        # TypeScript interfaces
│       ├── routes/
│       │   ├── planning.ts     # Planning API endpoints
│       │   ├── export.ts       # Export endpoints
│       │   └── admin.ts        # Admin/analytics endpoints
│       ├── services/
│       │   ├── planningEngine.ts   # Mock LLM service (replace with real)
│       │   └── database.ts     # SQLite logging service
│       ├── middleware/
│       │   └── safetyLayer.ts  # Disclaimer & safety middleware
│       └── utils/
│           └── logger.ts       # Winston logging
│
└── frontend/                   # React + TypeScript UI
    ├── Dockerfile
    ├── nginx.conf
    ├── package.json
    ├── vite.config.ts
    └── src/
        ├── App.tsx             # Main app component
        ├── main.tsx            # Entry point
        ├── index.css           # Global styles
        ├── components/
        │   ├── Header.tsx      # Navigation header
        │   ├── Disclaimer.tsx  # Safety disclaimer component
        │   └── Checklist.tsx   # Documentation checklist
        ├── pages/
        │   ├── DeviceForm.tsx      # Device description form
        │   ├── PlanningResults.tsx # Results display
        │   ├── ExplainPlan.tsx     # Detailed explanations
        │   └── AdminView.tsx       # Admin analytics
        └── services/
            └── api.ts          # API client
```

---

## 🔌 API Endpoints

### Planning

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/planning/generate` | Generate regulatory plan from device description |
| GET | `/api/planning/options` | Get form field options |

### Export

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/export/markdown` | Export plan as Markdown |
| POST | `/api/export/json` | Export plan as JSON |

### Admin

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/sessions` | List anonymized sessions |
| GET | `/api/admin/statistics` | Get usage statistics |
| GET | `/api/admin/health` | Health check |

---

## 🔧 Integrating a Real LLM/RAG Service

The current implementation uses a **mock planning engine** with deterministic logic. To integrate a real LLM:

### 1. Locate the Integration Point

See `backend/src/services/planningEngine.ts`:

```typescript
// The MockPlanningEngine class implements PlanningEngineInterface
// Replace this with a real implementation

export interface PlanningEngineInterface {
  generatePlan(device: DeviceDescription): Promise<PlanningResult>;
  getDisclaimer(): string;
}
```

### 2. Create a Real Implementation

```typescript
import { OpenAI } from 'openai';

class RealPlanningEngine implements PlanningEngineInterface {
  private llm: OpenAI;
  private vectorStore: YourVectorStore;  // e.g., Pinecone, Weaviate

  async generatePlan(device: DeviceDescription): Promise<PlanningResult> {
    // 1. Retrieve relevant regulatory passages using RAG
    const context = await this.vectorStore.search(
      device.intendedPurpose,
      { filter: { regulation: ['MDR', 'IVDR', 'AI_ACT'] } }
    );

    // 2. Construct prompt with device info and retrieved context
    const prompt = this.buildPrompt(device, context);

    // 3. Call LLM for structured JSON output
    const response = await this.llm.chat.completions.create({
      model: 'gpt-4',
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
    });

    // 4. Parse and validate response
    return this.parseAndValidate(response);
  }
}
```

### 3. Environment Variables

Add your API keys to the environment:

```bash
OPENAI_API_KEY=sk-...
VECTOR_STORE_URL=...
```

---

## 📊 Database Schema

The application uses SQLite for session logging:

```sql
CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  timestamp TEXT NOT NULL,
  device_type TEXT NOT NULL,
  invasiveness TEXT NOT NULL,
  has_ai_ml INTEGER NOT NULL,
  suggested_risk_class TEXT NOT NULL,
  processing_time_ms INTEGER NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```

Data is stored anonymously - no intended purpose or detailed device information is logged.

---

## 🎨 Customization

### Styling

The frontend uses CSS custom properties for theming. Edit `frontend/src/index.css`:

```css
:root {
  --color-accent-primary: #06b6d4;
  --color-bg-primary: #0a0f1a;
  /* ... */
}
```

### Adding New Risk Factors

Edit `backend/src/routes/planning.ts`:

```typescript
commonRiskFactors: [
  'Diagnosis support',
  'Your new factor here',
  // ...
]
```

---

## 🧪 Testing

```bash
# Backend
cd backend
npm test

# Frontend
cd frontend
npm test
```

---

## 📝 License

This project is for research and educational purposes. See LICENSE file for details.

---

## 🙏 Acknowledgments

- EU MDR 2017/745
- EU IVDR 2017/746
- EU AI Act 2024/1689
- MDCG Guidance Documents
- IMDRF Guidelines

---

**Remember:** This tool is a research prototype. Always verify regulatory requirements with official sources and qualified professionals.

