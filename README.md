# IT Inventory

IT Inventory is an asset management portal with a Next.js frontend and an Express/MongoDB backend.

## Project structure

- `frontend/` - Next.js web application
- `backend/` - Express API and MongoDB models

## Run locally

Install dependencies in each application:

```bash
cd backend
npm install
cd ../frontend
npm install
```

Create `backend/.env` from `backend/.env.example`:

```env
PORT=5000
MONGODB_URI=your-mongodb-connection-string
FRONTEND_URL=http://localhost:3000
GEMINI_API_KEY=your-gemini-api-key
```

Create `frontend/.env.local` from `frontend/.env.example`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Keep `.env` files local; they are ignored by Git. Browser API calls and photo uploads go directly to the backend; do not proxy uploads through Next.js.

Run the backend and frontend in separate terminals:

```bash
cd backend
npm run dev
```

```bash
cd frontend
npm run dev
```

## Cloud deployment

Deploy the backend and frontend as separate services from this repository:

### Render (backend)

- Root Directory: `backend`
- Build Command: `npm install`
- Start Command: `npm start`
- Set `MONGODB_URI` to the MongoDB Atlas connection string.
- Set `FRONTEND_URL` to the deployed Vercel site origin, such as `https://your-project.vercel.app`. Vercel preview subdomains are also allowed.
- Set `GEMINI_API_KEY` if AI search is needed. Render supplies `PORT` automatically.

### Vercel (frontend)

- Root Directory: `frontend`
- Set `NEXT_PUBLIC_API_URL` to the Render service origin, such as `https://your-service.onrender.com` (no trailing slash or `/api`).

Photos are limited to five per asset and 5 MB per file. The backend checks file signatures, converts uploads to WEBP, and stores full-size and thumbnail images in MongoDB GridFS.

Run the backend tests with `cd backend && npm test`.
