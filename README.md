<<<<<<< HEAD
# PaperGen

A minimal, clean **Student Question Paper Generator** built with Next.js (App Router, TypeScript), Tailwind CSS, Supabase, Groq, and jsPDF.

## Features

- **Notes Analysis & Paper Generation**: Paste study notes or upload `.txt`/`.pdf` files to extract key topics and generate structured exam papers (MCQ, Short Answer, Long Answer).
- **Printable & PDF Export**: Clean printable layout with an optional **Show Answers** toggle, plus A4 PDF export via `jsPDF` (with an optional Answer Key page).
- **History**: Browse and reopen previously generated question papers stored in Supabase (`pg_papers`).
- **API Keys & Rate Limiting**: Generate/revoke `pgk_live_...` keys at `/keys` (SHA-256 hashed, 30 requests/min per key).
- **Versioned REST API (`/api/v1/*`)**: Full OpenAPI 3.0 spec at `/api/v1/openapi.json` and interactive docs at `/docs`.
- **Webhooks**: Subscribe to `paper.generated` and `paper.deleted` events with HMAC-SHA256 `x-papergen-signature` verification, 3x retries, and delivery logs at `/webhooks`.

## Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and fill in your values:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   GROQ_API_KEY=your-groq-api-key
   GROQ_MODEL=llama-3.3-70b-versatile
   ```

3. **Create database tables**:
   Run `supabase/pg_tables.sql` in your Supabase SQL Editor.

4. **Run the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## API Usage

All `/api/v1/*` endpoints require the `x-api-key` header:

```bash
curl -X POST http://localhost:3000/api/v1/papers \
  -H "Content-Type: application/json" \
  -H "x-api-key: pgk_live_your_key" \
  -d '{
    "notes": "Photosynthesis converts light energy into chemical energy...",
    "config": {
      "totalMarks": 30,
      "difficulty": "medium",
      "mcqCount": 5,
      "shortCount": 3,
      "longCount": 1
    }
  }'
```

See `/docs` in the running app for full endpoint, error, and webhook signature documentation.

## Deployment

Deploy to **Vercel** or any Node.js host:
1. Push your repository to GitHub (`.env.local` is gitignored).
2. Add all 5 environment variables from `.env.example` in your hosting provider's dashboard.
3. Run `npm run build` and `npm start`.
=======
# QP_Genrator
THis is a  repo where you guess can generate question papers by submitting your notes . 
>>>>>>> ffeb9862e5c127a5ba87551cff45e362faaa97dc
