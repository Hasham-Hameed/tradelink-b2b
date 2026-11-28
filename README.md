# TradeLink — AI-Powered B2B Marketplace
FastAPI + PostgreSQL (Neon) + plain HTML/CSS/JS, hosted free on Vercel. AI: Google Gemini API (free tier).
See the steps in the chat reply / below:
1. Neon.tech → create free project → copy connection string → DATABASE_URL
2. aistudio.google.com → create API key → GEMINI_API_KEY
3. Push this folder to GitHub, import in Vercel, add env vars from `.env.example`, deploy
4. Log in with ADMIN_EMAIL / ADMIN_PASSWORD for the admin dashboard
Run tests: `python tests/test_logic.py`
