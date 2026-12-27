<div align="center">

<img src="docs/screenshots/logo.svg" alt="RAG-Claim logo" width="88" />

# RAG-Claim

**Motorcycle Warranty Claim RAG Pre-Assessment System**

Grounded policy RAG with deterministic warranty math, 7-rule guardrails, and ID/EN support.

<p>
  <img src="https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python 3.12" />
  <img src="https://img.shields.io/badge/FastAPI-0.168-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI 0.168" />
  <img src="https://img.shields.io/badge/LangChain-LCEL-1C3C3C?style=flat-square&logo=langchain&logoColor=white" alt="LangChain LCEL" />
  <img src="https://img.shields.io/badge/React-19.3-149ECA?style=flat-square&logo=react&logoColor=white" alt="React 19.3" />
  <img src="https://img.shields.io/badge/TypeScript-7.1-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 7.1" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4.3" />
  <img src="https://img.shields.io/badge/Pinecone-8.1-00A98F?style=flat-square&logo=pinecone&logoColor=white" alt="Pinecone 8.1" />
  <img src="https://img.shields.io/badge/Groq-gpt--oss--20b-F55036?style=flat-square" alt="Groq openai/gpt-oss-20b" />
  <img src="https://img.shields.io/badge/Embeddings-multilingual--e5--small-FFD21E?style=flat-square&logo=huggingface&logoColor=black" alt="Multilingual E5 Small" />
</p>

<p>
  <a href="#overview">Overview</a> &middot;
  <a href="#screenshots">Screenshots</a> &middot;
  <a href="#purpose">Purpose</a> &middot;
  <a href="#tech-stack">Tech Stack</a> &middot;
  <a href="#getting-started">Setup</a> &middot;
  <a href="#license">License</a>
</p>

</div>

---

<a id="overview"></a>

## ◈ What Is This Project?

RAG-Claim gives motorcycle workshop front-desk staff a fast, auditable preliminary warranty check before technician teardown. Staff enter the motorcycle category (`matic`, `bebek`, or `sport`), odometer reading, optional purchase date, last periodic service record, modification flags, and the customer complaint in Indonesian or English.

The backend separates deterministic rules from language generation across three stages. Python calculates exact age and mileage expiries in the `Asia/Jakarta` timezone, validates the 4-month / 4,000-km periodic service interval, and scans complaints for safety-critical hazards. LangChain (`PineconeVectorStore` + `HuggingFaceEmbeddings`) retrieves matching clauses from three Indonesian corporate policy PDFs using `intfloat/multilingual-e5-small` embeddings alongside mandatory policy clauses (`KG-1.1`, `KG-2.1`, `KG-3.1`). A LangChain LCEL chain (`ChatPromptTemplate | ChatGroq | StrOutputParser`) calls Groq (`openai/gpt-oss-20b`) to draft a structured JSON assessment, and a 7-rule Python guardrail verifies that draft against the computed facts before the UI renders gauges, safety banners, and expandable verbatim Indonesian citations.

> [!NOTE]
> RAG-Claim runs locally or on an internal workshop network with no user authentication, claim history database, or public internet rate limiting. To inspect the interface without Pinecone or Groq credentials, set `VITE_USE_MOCK_API=true` in `frontend/.env.development`.

---

<a id="screenshots"></a>

## ◈ Screenshots

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/workspace-dark.png" alt="RAG-Claim Diagnostic Console in Dark Mode" width="100%" /><br />
      <b>Diagnostic Console (Dark Mode)</b><br />
      <sub>Split-pane workshop layout with vehicle spec rail, warranty limit ledger, and bottom-docked complaint composer.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/assessment-covered.png" alt="Active Covered Assessment with Dual-Ring Telemetry" width="100%" /><br />
      <b>Covered Verdict &amp; Dual-Ring Telemetry</b><br />
      <sub>Indonesian assessment showing grounded status, clickable citation chips, concentric age/odometer ring, and service compliance.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/assessment-light-safety.png" alt="Matte Light Mode English Assessment with Safety Warning Banner" width="100%" /><br />
      <b>Safety Alert &amp; Matte Light Mode (EN)</b><br />
      <sub>English UI on eye-friendly low-glare slate surfaces with priority brake/fuel-leak warnings and guardrail override tags.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/workshop-guide.png" alt="Two-Page Workshop Brief Onboarding Modal" width="100%" /><br />
      <b>Workshop Brief Modal</b><br />
      <sub>First-visit two-page staff reference explaining input specs, dual-ring reading, and safety alert priority.</sub>
    </td>
  </tr>
</table>

---

<a id="purpose"></a>

## ◈ What Is It Used For?

- **Eliminate LLM date and mileage errors:** Python computes inclusive warranty boundaries (`36 mo / 36,000 km` engine, `24 mo / 24,000 km` electrical, `12 mo / 12,000 km` frame, `6 mo / 6,000 km` battery) with month-end clamping and enforces the `4 mo / 4,000 km` engine-only periodic service rule.
- **Stop unsupported policy refusals:** The 7-rule guardrail drops unretrieved clause codes, overrides expired warranties (`KG-1.1`) or overdue engine service (`KG-2.1`) into `LIKELY_NOT_COVERED`, routes modifications (`KG-3.1`) or missing dates to `NEEDS_CHECK`, and clears conflicting LLM prose on every override.
- **Serve bilingual teams from one Indonesian source:** Workshop staff query and read assessments in Indonesian (`ID`) or English (`EN`) while every expandable clause card displays the exact Indonesian wording from the official PDFs.
- **Surface workshop hazards above coverage rules:** Deterministic bilingual regex matching detects `BRAKE`, `FUEL_LEAK`, and `ELECTRICAL_BURN` symptoms and attaches safety warnings even when Pinecone or Groq returns a `503` error.

<p align="center">
  <img src="docs/screenshots/architecture.png" alt="RAG-Claim System Architecture" width="100%" />
</p>

### API Endpoints

| Method | Path                | Purpose                                                                                                                                                     |
| :----- | :------------------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/`                 | Serves the built React SPA from `frontend/dist/` when present.                                                                                              |
| `GET`  | `/api/health`       | Liveness check returning `{"status": "ok"}`.                                                                                                                |
| `POST` | `/api/claims/check` | Validates input, runs math + safety + Pinecone retrieval + Groq assessment + guardrails, and returns an exclusive `{ "data": ..., "error": ... }` envelope. |

### Core Backend Modules

| Module | Responsibility |
| :--- | :--- |
| [backend/app/calculator.py](backend/app/calculator.py) | Computes component warranty states (`ACTIVE`, `EXPIRED`, `UNKNOWN`), expiry dates in `Asia/Jakarta`, and `4 mo / 4,000 km` service compliance. |
| [backend/app/safety.py](backend/app/safety.py) | Detects Indonesian and English safety keywords (`BRAKE`, `FUEL_LEAK`, `ELECTRICAL_BURN`). |
| [backend/app/embeddings.py](backend/app/embeddings.py) | LangChain `Embeddings` adapter (`HuggingFaceEmbeddings`) enforcing E5 `passage:` and `query:` prefixes with L2 normalization. |
| [backend/app/retriever.py](backend/app/retriever.py) | Queries top-5 category-filtered LangChain `Document` matches via `PineconeVectorStore` and fetches mandatory clauses (`KG-1.1`, `KG-2.1`, `KG-3.1`). |
| [backend/app/llm.py](backend/app/llm.py) | Runs a LangChain LCEL chain (`ChatPromptTemplate \| ChatGroq \| StrOutputParser`) over `openai/gpt-oss-20b` with `<complaint_data>` isolation, timeout/TPM retries, non-retried daily quota detection, and schema/clause fallback handling. |
| [backend/app/guardrail.py](backend/app/guardrail.py) | Enforces the 7 deterministic override rules, removes hallucinated codes, injects mandatory clauses, and clears stale prose when `corrected=true`. |
| [backend/app/schemas.py](backend/app/schemas.py) | Defines strict Pydantic v2 models (`extra="forbid"`) for clauses, request validation, structured LLM responses, and API error envelopes. |

### Verified Checks

| Suite | Scope | Verified Result |
| :--- | :--- | :--- |
| Backend Unit & Contract Tests | `pytest backend/tests -v` (calculator boundaries, LangChain LCEL/E5/retriever, E1-E8 errors, safety detector, 7 guardrail rules, schemas, PDF round-trip) | `54 / 54` passed (`2.25s`) |
| Knowledge Base Ingestion | `backend/scripts/ingest.py` (`Document` + `PineconeVectorStore`) across 3 corporate Indonesian PDFs | `33 / 33` unique clauses (`16` KG, `10` FAQ, `7` PP), `384d` cosine vectors upserted |
| Live Bilingual Evaluation | `backend/scripts/evaluate_bilingual.py` (`20 × 2` runs against live Pinecone + Groq LangChain stack) | `39 / 40` passed (target `>= 36 / 40`), `19 / 20` ID/EN status agreement (target `>= 18 / 20`) |
| Frontend Build, Lint & Mobile `360px` | `npm --prefix frontend run build`, `oxlint`, and headless Chrome `360px` viewport check | `0` TS errors, `0` lint errors, `scrollWidth === 360px` (1-column) |

---

<a id="tech-stack"></a>

## ◈ Tech Stack

| Layer | Technology | Usage |
| :--- | :--- | :--- |
| Frontend Core | React `19.3.1`, TypeScript `~7.1.2`, Vite `8.4.5` | Strict-typed SPA console (`zero any`) with live FastAPI integration and optional mock client. |
| UI & Styling | Tailwind CSS `4.3.5`, shadcn `4.24.1`, `@base-ui/react 1.10.0`, `lucide-react 1.96.0` | Full-viewport dark & matte-light diagnostic console, dual-ring SVG telemetry, and circular ripple theme transitions. |
| Localization & Linting | `i18next 27.2.17`, `react-i18next 18.0.5`, `oxlint 1.98.0` | Instant Indonesian (`ID`) and English (`EN`) UI switching plus fast static linting. |
| Backend API | Python `3.12`, FastAPI `0.168.5`, Uvicorn `0.58.0`, Pydantic `2.14.4` | REST endpoint, strict schema validation, dependency injection, and static SPA serving. |
| RAG Orchestration | `langchain-core 1.9.6`, `langchain-groq 1.2.1`, `langchain-huggingface 1.3.0`, `langchain-pinecone 0.3.0` | Modular LCEL chain (`ChatPromptTemplate \| ChatGroq \| StrOutputParser`), `Document` ingestion, and `PineconeVectorStore` retrieval (no LangGraph). |
| Retrieval & Embeddings | Pinecone `8.1.2`, `sentence-transformers 6.3.0`, `intfloat/multilingual-e5-small`                         | Asymmetric `passage:` / `query:` 384-dim cosine vector search with category metadata filtering.                      |
| LLM Inference          | `groq 1.7.0` (`openai/gpt-oss-20b` via `ChatGroq`)                                                        | Structured JSON claim assessment with `reasoning_effort="low"` and `temperature=0.0`.                                |
| PDF Pipeline           | `fpdf2 2.9.0`, `pypdf 7.4.2`                                                                              | Formal monochrome corporate Indonesian policy PDF generation and clause-level text extraction.                       |
| Automated Testing      | `pytest 9.2.0`, `httpx 0.29.0`                                                                            | Deterministic backend unit, guardrail, error-contract, and FastAPI endpoint test suite.                              |

---

<a id="getting-started"></a>

## ◈ Getting Started

### Prerequisites

- Python `3.12+`
- Node.js `20+` and `npm`
- API keys for [Groq](https://console.groq.com/) and [Pinecone](https://app.pinecone.io/)

### 1. Clone & Configure

```powershell
git clone https://github.com/mifthrizky/RAG-CLAIM
cd RAG-CLAIM

# Create Python virtual environment and install backend dependencies
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt

# Install frontend dependencies
npm --prefix frontend install

# Configure environment variables
Copy-Item .env.example .env
```

Open `.env` and fill in `GROQ_API_KEY` and `PINECONE_API_KEY`.

### 2. Index Policy PDFs into Pinecone

Three generated corporate Indonesian warranty PDFs live under `backend/data/pdfs/`. Run the ingestion script once to create the `rag-claim-clauses` serverless index and upsert all 33 clauses:

```powershell
# Optional: parse and validate PDFs locally without calling Pinecone
.\.venv\Scripts\python.exe backend\scripts\ingest.py --dry-run

# Full embedding + Pinecone upsert (downloads intfloat/multilingual-e5-small on first run)
.\.venv\Scripts\python.exe backend\scripts\ingest.py
```

### 3. Build & Run Locally

**Single-origin mode (recommended):** build the React app once and let FastAPI serve both the UI and API on one port.

```powershell
npm --prefix frontend run build
.\.venv\Scripts\python.exe -m uvicorn --app-dir backend app.main:app --host 127.0.0.1 --port 8000
```

Open `http://127.0.0.1:8000` in your browser.

**Development hot-reload mode:** run the backend and Vite dev server in separate terminals.

```powershell
# Terminal 1: FastAPI API
.\.venv\Scripts\python.exe -m uvicorn --app-dir backend app.main:app --host 127.0.0.1 --port 8000 --reload

# Terminal 2: Vite dev server (http://127.0.0.1:5173)
npm --prefix frontend run dev
```

### 4. Test, Lint & Build

```powershell
# Backend unit & API contract tests
.\.venv\Scripts\python.exe -m pytest backend\tests -v

# Frontend lint and production TypeScript + Vite build
npm --prefix frontend run lint
npm --prefix frontend run build
```

<details>
<summary><b>▸ Build, Architecture &amp; Operational Details</b></summary>

#### Environment Variable Reference

Verified from [.env.example](.env.example), [backend/app/config.py](backend/app/config.py), and [frontend/.env.example](frontend/.env.example):

| Variable              | Location                    | Default                          | Required | Purpose                                                                                    |
| :-------------------- | :-------------------------- | :------------------------------- | :------- | :----------------------------------------------------------------------------------------- |
| `GROQ_API_KEY`        | `.env`                      | (none)                           | Yes      | API key for Groq chat completions.                                                         |
| `GROQ_MODEL`          | `.env`                      | `openai/gpt-oss-20b`             | No       | Groq model ID for structured JSON assessments.                                             |
| `EMBEDDING_MODEL`     | `.env`                      | `intfloat/multilingual-e5-small` | No       | Hugging Face model ID for 384-dim embeddings.                                              |
| `PINECONE_API_KEY`    | `.env`                      | (none)                           | Yes      | API key for Pinecone serverless vector index.                                              |
| `PINECONE_INDEX_NAME` | `.env`                      | `rag-claim-clauses`              | No       | Target Pinecone index name (`dim=384`, `cosine`).                                          |
| `VITE_USE_MOCK_API`   | `frontend/.env.development` | `false`                          | No       | Set to `true` to run the UI against local deterministic dummy responses without a backend. |

#### Repository Structure

```text
RAG-CLAIM/
├── .env.example
├── .gitignore
├── README.md
├── backend/
│   ├── requirements.txt
│   ├── app/
│   │   ├── calculator.py       # Warranty & periodic service math (Asia/Jakarta)
│   │   ├── config.py           # Pydantic BaseSettings loader
│   │   ├── embeddings.py       # LangChain E5HuggingFaceEmbeddings adapter
│   │   ├── guardrail.py        # 7-rule post-LLM deterministic guardrail
│   │   ├── llm.py              # LangChain ChatGroq LCEL client (E3-E6, E8)
│   │   ├── main.py             # FastAPI routes, error envelopes, SPA mount
│   │   ├── retriever.py        # LangChain PineconeVectorStore + mandatory clauses
│   │   ├── safety.py           # Bilingual safety keyword detector
│   │   └── schemas.py          # Strict Pydantic v2 contracts
│   ├── data/
│   │   └── pdfs/
│   │       ├── ketentuan_garansi.pdf   # 16 KG-* warranty & exclusion clauses
│   │       ├── faq_garansi.pdf         # 10 FAQ-* workshop FAQ clauses
│   │       └── prosedur_pengajuan.pdf  # 7 PP-* inspection & staff SOP clauses
│   ├── scripts/
│   │   ├── generate_pdfs.py    # Rebuilds the 3 corporate Indonesian PDFs
│   │   ├── ingest.py           # Parses PDFs, embeds with E5, upserts Pinecone
│   │   └── evaluate_bilingual.py # Live 20-scenario ID/EN evaluation harness
│   └── tests/
│       ├── test_phase2.py      # Calculator, safety, guardrail, API & retry tests
│       └── test_schemas.py     # Schema validation & PDF round-trip tests
├── docs/
│   └── screenshots/            # Brand icon, architecture diagram, UI captures
└── frontend/
    ├── .env.example
    ├── package.json
    ├── public/logo.svg
    └── src/
        ├── App.tsx
        ├── api/                # Live FastAPI client + optional mock service
        ├── components/claim/   # Form, composer, status card, dual-ring gauges, modal
        ├── lib/                # Client-side Jakarta date & form validation
        ├── locales/            # id.json & en.json translation bundles
        └── types/claim.ts      # Strict TypeScript API & form contracts
```

#### Offline PDF Regeneration & Live Bilingual Evaluation

```powershell
# Regenerate all 3 formal Indonesian policy PDFs under backend/data/pdfs/
.\.venv\Scripts\python.exe backend\scripts\generate_pdfs.py

# Recreate the Pinecone index from scratch and re-upsert all 33 clauses
.\.venv\Scripts\python.exe backend\scripts\ingest.py --recreate

# Run the live 20-scenario x 2-language (40 runs) evaluation against Pinecone + Groq
# Note: consumes ~40 Groq requests; respects free-tier TPM pacing (~10 min runtime)
.\.venv\Scripts\python.exe backend\scripts\evaluate_bilingual.py
```

#### v1 Scope Boundaries

- Outputs represent preliminary estimates; technicians make the final claim decision after physical inspection.
- Version 1 omits a relational database, claim history log, user login, and public internet rate limiter.
- The three Indonesian PDFs under `backend/data/pdfs/` contain synthetic corporate workshop policy clauses (`PT Nusantara Motor Utama Tbk`) aligned to standard 4-component warranty rules.

</details>

---

<a id="license"></a>

## ◈ Credits & License

Created by [**Miftah Rizky**](https://github.com/mifthrizky).

Built with [`intfloat/multilingual-e5-small`](https://huggingface.co/intfloat/multilingual-e5-small), `openai/gpt-oss-20b` via [Groq](https://groq.com/), [LangChain](https://www.langchain.com/), [Pinecone](https://www.pinecone.io/), [FastAPI](https://fastapi.tiangolo.com/), [React](https://react.dev/), [Tailwind CSS](https://tailwindcss.com/), [shadcn/ui](https://ui.shadcn.com/), and [Lucide](https://lucide.dev/).

This repository does not ship with a `LICENSE` file. Add a license file before public redistribution.
