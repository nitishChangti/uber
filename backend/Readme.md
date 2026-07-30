# Backend — Express API

This folder contains the Express-based backend for the Uber Clone app. It provides the REST API and Socket.io server used by the frontend.

## Quick Backend Setup

Prerequisites: Node.js 16+, MongoDB instance

1) Install dependencies

```bash
cd backend
npm install
```

2) Create `.env` in `backend/` (example values):

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/uber
ACCESS_TOKEN_SECRET=your_access_secret
REFRESH_TOKEN_SECRET=your_refresh_secret
RAPID_API_KEY=your_trueway_api_key
RAPID_API_KEY_MATRIX=your_trueway_api_key
RAPID_API_KEY_SUGGESTIONS=your_trueway_api_key
NODE_ENV=development
```

3) Run in development

```bash
npm run dev
```

The server entry point is `backend/src/index.js`. The Express app is defined in `backend/src/app.js` and Socket.io logic is in `backend/src/socket.js`.

## Useful Scripts

- `npm run dev` — start development server (nodemon)
- `npm start` — start production server

## Important Environment Variables

- `MONGODB_URI` — MongoDB connection string
- `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET` — JWT secrets
- `RAPID_API_KEY*` — keys for Trueway/Rapid maps APIs (optional)

## Key Backend Routes (examples)

- `POST /users/register`, `POST /users/login`, `GET /users/profile`
- `POST /rides/create`, `GET /rides/get-fare`, `PUT /rides/confirm`, `PUT /rides/start`, `PUT /rides/finish`
- `GET /maps/get-coordinates`, `GET /maps/get-distance-time`, `GET /maps/get-suggestions`

## Development Notes

- Socket.io is used for real-time ride events and location tracking.
- Authentication is JWT-based with refresh token rotation; refresh tokens may be stored in cookies and blacklisted on logout.
- Geospatial queries use a `2dsphere` index on captain location.

## Where to look in code

- Server bootstrap: `backend/src/index.js`
- Express app: `backend/src/app.js`
- Socket handlers: `backend/src/socket.js`
- Controllers: `backend/src/controllers/` (ride, user, captain, map)
- Models: `backend/src/models/`

If you need a more detailed API reference or example requests, I can generate a concise API doc file for the backend.
