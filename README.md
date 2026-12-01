# TradeLink: AI-Powered B2B Marketplace

A marketplace where wholesale buyers and suppliers trade in one place. Buyers search products, see bulk prices, request quotations and place orders. Suppliers manage products, stock, quotations and orders. An AI assistant helps with product search and supplier matching, and it only answers from real platform data.

**Live demo:** https://tradelink-topaz.vercel.app

## Features

- Buyer, supplier and admin roles, each with its own dashboard and charts
- Product catalog with search, filters and quantity-based bulk pricing
- Request for quotation (RFQ): one request reaches many suppliers, and the buyer compares the quotes and accepts one
- Order placement and tracking, with stock updated safely
- Supplier tools: stock management, low-stock alerts, order handling
- AI assistant: product search, supplier matching, recommendations and a business assistant
- Secure by design: hashed passwords, token-based login, role checks and server-side API keys

## Tech stack

| Part | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Python, FastAPI |
| Database | PostgreSQL (Neon) |
| AI | Groq, with Google Gemini as backup |
| Hosting | Vercel |

## Project structure

```
api/index.py        FastAPI backend (auth, products, RFQs, orders, AI)
backend/logic.py    Bulk pricing, password hashing, AI output checks
public/             Frontend (index.html, app.js, style.css)
tests/              Unit tests
vercel.json         Routes /api/* to the backend
requirements.txt    Python dependencies
```

## How the AI stays honest

1. The backend loads real products from the database and gives them to the model as data.
2. The model must use only that data and must not invent products, suppliers or prices.
3. Every product or supplier ID the model returns is checked against the database, and anything that does not exist is removed.
4. The buyer always makes the final decision.

## Deploy your own (free)

1. Create a free PostgreSQL database at neon.tech and copy the connection string.
2. Create a free API key at console.groq.com.
3. Push this repository to GitHub.
4. Import it into Vercel with the **Other** framework preset.
5. Add these environment variables in Vercel:

| Name | Purpose |
|---|---|
| `DATABASE_URL` | Neon connection string |
| `JWT_SECRET` | Long random string for signing logins |
| `ADMIN_EMAIL` | Admin login email |
| `ADMIN_PASSWORD` | Admin login password |
| `GROQ_API_KEY` | Main AI provider |
| `GROQ_MODEL` | Optional, Groq model name |
| `GEMINI_API_KEY` | Optional, backup AI provider |

6. Deploy, then open `/api/health`. It should return `{"ok":true}`.

Never commit real keys. The tables are created automatically on the first request.

## Run the tests

```
python tests/test_logic.py
```

## Roadmap

- [ ] Payment gateway (sandbox mode)
- [ ] Notifications
- [ ] Invoice generation
- [ ] Saved suppliers and wishlist
- [ ] Buyer and supplier messaging

## Author

Hasham Hameed, Computer Science student aiming for AI engineering.