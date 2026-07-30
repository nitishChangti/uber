# Frontend — React + Vite

This folder contains the React frontend built with Vite. It consumes the backend API and connects via Socket.io for real-time updates.

## Quick Frontend Setup

Prerequisites: Node.js 16+

1) Install dependencies

```bash
cd frontend
npm install
```

2) Create `.env` in `frontend/` with backend URL:

```env
VITE_BASE_URL=http://localhost:3000
```

3) Run development server

```bash
npm run dev
```

Open the URL shown by Vite (usually `http://localhost:5173`).

## Useful Scripts

- `npm run dev` — start Vite dev server
- `npm run build` — build production assets
- `npm run preview` — preview production build locally
- `npm run lint` — run ESLint

## Where to look in code

- App entry: `frontend/src/main.jsx`
- Main component: `frontend/src/App.jsx`
- Pages: `frontend/src/pages/`
- Components: `frontend/src/components/`
- Store (Redux): `frontend/src/store/`

## Development Notes

- Ensure `VITE_BASE_URL` points to the running backend during development.
- Socket.io client is configured in the frontend store/slices (`socketSlice.js`).
- For production, build the frontend and serve the `dist/` folder from your static server or CDN.

If you want, I can add a short developer guide with common troubleshooting steps (CORS, Socket.io over HTTPS, env var issues).
