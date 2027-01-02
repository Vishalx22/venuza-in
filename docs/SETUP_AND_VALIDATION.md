# Setup and Validation

## Prerequisites

- Node.js 20 or newer
- Python 3.11 or newer
- Access to the existing Supabase project for integration testing

## Frontend

```powershell
npm install --prefix frontend
Copy-Item frontend/.env.example frontend/.env
npm --prefix frontend run dev
```

Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_API_BASE_URL`.

## Backend

```powershell
python -m pip install -r backend/requirements.txt
Copy-Item backend/.env.example backend/.env
python -m uvicorn app.main:app --app-dir backend --reload --port 8000
```

Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in `backend/.env`. Do not put a service-role key in browser code or commit it.

## Validation

```powershell
npm test --prefix frontend
npm run build --prefix frontend
python -m compileall -q backend
$env:PYTHONPATH="backend"; python -m pytest backend/tests -q
```

Backend health:

```powershell
Invoke-RestMethod http://127.0.0.1:8000/api/v1/health
```
