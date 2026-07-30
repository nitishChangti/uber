# Uber Clone

This repository contains a full-stack Uber-like app (frontend + backend). The README below includes Quick Start, detailed API docs, database design, deployment notes, and development guidance.

## What you get
- React + Vite frontend (in `frontend/`)
- Express + Node backend with Socket.io (in `backend/`)
- MongoDB persistence with Mongoose

## Prerequisites
- Node.js 16+ and npm
- MongoDB running locally or accessible remotely

## Quick Start (local)

1) Install dependencies for both projects

```bash
cd backend && npm install
cd ../frontend && npm install
```

2) Create environment files

- Copy `backend/.env.example` (or create `.env`) and set `MONGODB_URI`, `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`, and Trueway/Rapid API keys if used.
- Set `VITE_BASE_URL` in `frontend/.env` to your backend URL (e.g. `http://localhost:3000`).

3) Run backend and frontend

Backend (development):
```bash
cd backend
npm run dev
```

Frontend (Vite dev server):
```bash
cd frontend
npm run dev
```

Open the frontend URL shown by Vite (usually `http://localhost:5173`).

## Useful npm scripts
- Backend: `npm run dev` (uses nodemon)
- Frontend: `npm run dev`, `npm run build`, `npm run preview`, `npm run lint`

## Environment variables (high level)
- Backend: `PORT`, `MONGODB_URI`, `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`, `RAPID_API_KEY*`
- Frontend: `VITE_BASE_URL`

## API Documentation

### Ride APIs

#### GET /rides/get-fare
Calculate fare for a route
- **Method**: GET
- **Query Params**: `pickup`, `destination`
- **Headers**: Authorization: Bearer {token}
- **Response**: Fare object for all vehicle types
- **Auth Required**: Yes

#### PUT /rides/confirm
Confirm ride (captain)
- **Method**: PUT
- **Headers**: Authorization: Bearer {token}, Content-Type: application/json
- **Body**:
```json
{
  "rideId": "string"
}
```
- **Response**: Updated ride object
- **Auth Required**: Yes

#### PUT /rides/start
Start ride (captain)
- **Method**: PUT
- **Headers**: Authorization: Bearer {token}, Content-Type: application/json
- **Body**:
```json
{
  "rideId": "string",
  "otp": "string"
}
```
- **Response**: Updated ride object
- **Auth Required**: Yes

#### PUT /rides/finish
Finish ride (captain)
- **Method**: PUT
- **Headers**: Authorization: Bearer {token}, Content-Type: application/json
- **Body**:
```json
{
  "rideId": "string"
}
```
- **Response**: Completed ride object
- **Auth Required**: Yes

### Location/Tracking APIs

#### GET /maps/get-coordinates
Get coordinates for address
- **Method**: GET
- **Query Params**: `address`
- **Headers**: Authorization: Bearer {token}
- **Response**: Coordinates object
- **Auth Required**: Yes

#### GET /maps/get-distance-time
Get distance and time between locations
- **Method**: GET
- **Query Params**: `origin`, `destination`
- **Headers**: Authorization: Bearer {token}
- **Response**: Distance and duration
- **Auth Required**: Yes

#### GET /maps/get-suggestions
Get location autocomplete suggestions
- **Method**: GET
- **Query Params**: `input`
- **Headers**: Authorization: Bearer {token}
- **Response**: Array of suggestions
- **Auth Required**: Yes

## Database Design

### Database Type
MongoDB with Mongoose ODM

### Collections

#### Users Collection
```javascript
{
  _id: ObjectId,
  username: String (required),
  email: String (required, unique),
  phone: String (required),
  password: String (required, hashed),
  refreshToken: String,
  role: String (enum: ["user", "admin"], default: "user"),
  socketId: String,
  rideHistory: [ObjectId] // References to Ride documents
}
```

#### Captains Collection
```javascript
{
  _id: ObjectId,
  fullName: String (required),
  email: String (required, unique),
  password: String (required, hashed),
  phone: String (required),
  socketId: String,
  status: String (enum: ["active", "inactive", "banned"], default: "inactive"),
  vehicle: {
    color: String (required),
    plate: String (required),
    capacity: Number (required),
    vehicleType: String (enum: ["car", "bike", "auto"], required)
  },
  location: {
    type: { type: String, enum: ["Point"], required },
    coordinates: [Number] // [longitude, latitude]
  },
  refreshToken: String,
  rideHistory: [ObjectId], // References to Ride documents
  totalEarnings: Number (default: 0),
  todayEarnings: Number (default: 0),
  weeklyEarnings: Number (default: 0),
  monthlyEarnings: Number (default: 0),
  totalCommissionPaid: Number (default: 0)
}
```

#### Rides Collection
```javascript
{
  _id: ObjectId,
  user: ObjectId (ref: "User", required),
  captain: ObjectId (ref: "Captain"),
  pickup: String (required),
  destination: String (required),
  fare: Number (required),
  status: String (enum: ["pending", "accepted", "ongoing", "completed", "cancelled"], default: "pending"),
  duration: Number, // in seconds
  distance: Number, // in meters
  paymentID: String,
  orderId: String,
  signature: String,
  otp: String (select: false, required),
  earning: {
    captainShare: Number (default: 0),
    platformCommission: Number (default: 0)
  }
}
```

#### Blacklist Tokens Collection
```javascript
{
  _id: ObjectId,
  token: String (required, unique),
  blacklistedAt: Date (default: Date.now)
}
```

### Relationships
- User ↔ Ride: One-to-Many (user can have multiple rides)
- Captain ↔ Ride: One-to-Many (captain can have multiple rides)
- Ride references both User and Captain

### Indexes
- 2dsphere index on Captain.location for geospatial queries
- Unique indexes on email fields for User and Captain
- Unique index on token for BlackListToken

## Authentication & Security

### Auth Method
JWT (JSON Web Tokens) with refresh token rotation

### Token Flow
1. User logs in → Server validates credentials
2. Server generates access token (short-lived) and refresh token (long-lived)
3. Access token sent in Authorization header for API calls
4. Refresh token stored in HTTP-only cookie
5. When access token expires, use refresh token to get new pair
6. On logout, blacklist the current access token

### Password Handling
- Passwords hashed with bcrypt (salt rounds: 10)
- Minimum length: 6 characters
- Stored as hashed strings in database

### Middleware Used
- **verifyJWT**: Validates JWT tokens on protected routes
- **roleAuth**: Role-based access control (user vs captain)
- **express-validator**: Input validation and sanitization
- **cors**: Cross-origin resource sharing configuration
- **cookie-parser**: Parse cookies for token storage

### Role-based Access Control
- **User Role**: Can book rides, view profile, ride history
- **Captain Role**: Can accept rides, update location, view earnings
- **Admin Role**: Planned for future platform management

## Real-time Features

### WebSocket Events

#### Connection Events
- **join**: User/Captain joins socket room
  - Payload: `{ userId: "string", userType: "user"|"captain" }`

#### Ride Events
- **new-ride**: New ride request sent to nearby captains
  - Payload: Ride object with user details
- **ride-confirmed**: Ride accepted by captain
  - Payload: Updated ride object
- **ride-started**: Ride begins with OTP verification
  - Payload: Ride object with OTP
- **ride-finished**: Ride completed
  - Payload: Completed ride object

#### Location Events
- **update-location-captain**: Captain location updates
  - Payload: `{ userId: "string", location: { coordinates: [lng, lat] } }`

### Event Flow
1. User creates ride → Server finds nearby captains → Emits "new-ride"
2. Captain accepts → Server notifies user → Emits "ride-confirmed"
3. Captain starts ride → Server notifies user → Emits "ride-started"
4. Captain finishes ride → Server notifies user → Emits "ride-finished"

## Setup & Installation

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or cloud instance)
- npm or yarn package manager
- Trueway API keys (for maps functionality)

### Backend Setup
1. Navigate to backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create `.env` file in backend root:
   ```env
   PORT=3000
   MONGODB_URI=mongodb://localhost:27017/uber
   ACCESS_TOKEN_SECRET=your_access_secret
   REFRESH_TOKEN_SECRET=your_refresh_secret
   RAPID_API_KEY=your_trueway_api_key
   RAPID_API_KEY_MATRIX=your_trueway_api_key
   RAPID_API_KEY_SUGGESTIONS=your_trueway_api_key
   ```

4. Start MongoDB service (if local)

5. Run development server:
   ```bash
   npm run dev
   ```

### Frontend Setup
1. Navigate to frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create `.env` file in frontend root:
   ```env
   VITE_BASE_URL=http://localhost:3000
   ```

4. Start development server:
   ```bash
   npm run dev
   ```

### Database Setup
1. Ensure MongoDB is running
2. Application will automatically create collections on first use
3. No manual schema migrations required (Mongoose handles schema)

### Running in Development
1. Start backend server (port 3000)
2. Start frontend server (Vite dev server, usually port 5173)
3. Open browser to frontend URL
4. Register as user and captain for testing

### Running in Production
1. Build frontend for production:
   ```bash
   cd frontend && npm run build
   ```

2. Set NODE_ENV=production in backend .env
3. Use process manager like PM2 for backend
4. Serve frontend build files with nginx/Apache
5. Configure HTTPS certificates
6. Set up MongoDB replica set for production

## Scripts

### Backend Scripts
- `npm run dev`: Start development server with nodemon

### Frontend Scripts
- `npm run dev`: Start Vite development server
- `npm run build`: Build for production
- `npm run lint`: Run ESLint
- `npm run preview`: Preview production build

## Deployment

### Deployment Readiness
- Environment variables properly configured
- HTTPS enabled for production
- CORS configured for frontend domain
- Database connection secured
- API keys secured in environment variables

### Environment-specific Configs
- **Development**: Local MongoDB, debug logging, CORS for localhost
- **Production**: Cloud MongoDB, error logging, CORS for production domain

### Known Deployment Issues
- Socket.io connection issues with HTTPS (ensure proper SSL configuration)
- CORS errors if frontend/backend domains don't match
- MongoDB connection timeouts in serverless environments
- File upload limits for profile images (multer configuration)

## Limitations & Known Issues

### Incomplete Features
- Payment gateway integration (Razorpay fields present but not fully implemented)
- Admin panel for platform management
- Push notifications for mobile apps
- Multi-language support
- Ride scheduling for future bookings

### Hardcoded Values
- Commission rate hardcoded at 10% in ride completion
- Base fares and per-km rates fixed in ride utilities
- Vehicle types limited to car, bike, auto

### Scalability Concerns
- No caching layer implemented (Redis planned)
- Single MongoDB instance (replica set recommended for production)
- No load balancing for multiple server instances
- Location-based queries may slow down with large captain base

## Future Improvements

### Technical Improvements
- Implement Redis for caching and session management
- Add comprehensive error logging and monitoring
- Implement rate limiting for API endpoints
- Add database indexing for better query performance
- Implement API versioning for backward compatibility

### Feature Enhancements
- Complete payment gateway integration
- Admin dashboard for platform management
- Push notifications for ride updates
- Ride scheduling and booking
- Multi-language support
- Driver rating and review system
- Emergency contact features
- In-app chat between rider and driver

### Performance Optimizations
- Implement pagination for ride history
- Add image compression for profile uploads
- Optimize location queries with geospatial indexing
- Implement background job processing for heavy tasks
- Add CDN for static asset delivery

## License & Author

### Project License
ISC License

### Author
Developed as a full-stack learning project. No specific author attribution in codebase.
- **Query Params**: pickup, destination
- **Headers**: Authorization: Bearer {token}
- **Response**: Fare object for all vehicle types
- **Auth Required**: Yes

#### PUT /rides/confirm
Confirm ride (captain)
- **Method**: PUT
- **Headers**: Authorization: Bearer {token}, Content-Type: application/json
- **Body**:
```json
{
  "rideId": "string"
}
```
- **Response**: Updated ride object
- **Auth Required**: Yes

#### PUT /rides/start
Start ride (captain)
- **Method**: PUT
- **Headers**: Authorization: Bearer {token}, Content-Type: application/json
- **Body**:
```json
{
  "rideId": "string",
  "otp": "string"
}
```
- **Response**: Updated ride object
- **Auth Required**: Yes

#### PUT /rides/finish
Finish ride (captain)
- **Method**: PUT
- **Headers**: Authorization: Bearer {token}, Content-Type: application/json
- **Body**:
```json
{
  "rideId": "string"
}
```
- **Response**: Completed ride object
- **Auth Required**: Yes

### Location/Tracking APIs

#### GET /maps/get-coordinates
Get coordinates for address
- **Method**: GET
- **Query Params**: address
- **Headers**: Authorization: Bearer {token}
- **Response**: Coordinates object
- **Auth Required**: Yes

#### GET /maps/get-distance-time
Get distance and time between locations
- **Method**: GET
- **Query Params**: origin, destination
- **Headers**: Authorization: Bearer {token}
- **Response**: Distance and duration
- **Auth Required**: Yes

#### GET /maps/get-suggestions
Get location autocomplete suggestions
- **Method**: GET
- **Query Params**: input
- **Headers**: Authorization: Bearer {token}
- **Response**: Array of suggestions
- **Auth Required**: Yes

## Database Design

### Database Type
MongoDB with Mongoose ODM

### Collections

#### Users Collection
```javascript
{
  _id: ObjectId,
  username: String (required),
  email: String (required, unique),
  phone: String (required),
  password: String (required, hashed),
  refreshToken: String,
  role: String (enum: ["user", "admin"], default: "user"),
  socketId: String,
  rideHistory: [ObjectId] // References to Ride documents
}
```

#### Captains Collection
```javascript
{
  _id: ObjectId,
  fullName: String (required),
  email: String (required, unique),
  password: String (required, hashed),
  phone: String (required),
  socketId: String,
  status: String (enum: ["active", "inactive", "banned"], default: "inactive"),
  vehicle: {
    color: String (required),
    plate: String (required),
    capacity: Number (required),
    vehicleType: String (enum: ["car", "bike", "auto"], required)
  },
  location: {
    type: { type: String, enum: ["Point"], required },
    coordinates: [Number] // [longitude, latitude]
  },
  refreshToken: String,
  rideHistory: [ObjectId], // References to Ride documents
  totalEarnings: Number (default: 0),
  todayEarnings: Number (default: 0),
  weeklyEarnings: Number (default: 0),
  monthlyEarnings: Number (default: 0),
  totalCommissionPaid: Number (default: 0)
}
```

#### Rides Collection
```javascript
{
  _id: ObjectId,
  user: ObjectId (ref: "User", required),
  captain: ObjectId (ref: "Captain"),
  pickup: String (required),
  destination: String (required),
  fare: Number (required),
  status: String (enum: ["pending", "accepted", "ongoing", "completed", "cancelled"], default: "pending"),
  duration: Number, // in seconds
  distance: Number, // in meters
  paymentID: String,
  orderId: String,
  signature: String,
  otp: String (select: false, required),
  earning: {
    captainShare: Number (default: 0),
    platformCommission: Number (default: 0)
  }
}
```

#### Blacklist Tokens Collection
```javascript
{
  _id: ObjectId,
  token: String (required, unique),
  blacklistedAt: Date (default: Date.now)
}
```

### Relationships
- User ↔ Ride: One-to-Many (user can have multiple rides)
- Captain ↔ Ride: One-to-Many (captain can have multiple rides)
- Ride references both User and Captain

### Indexes
- 2dsphere index on Captain.location for geospatial queries
- Unique indexes on email fields for User and Captain
- Unique index on token for BlackListToken

### Sample Documents

**User Document**:
```json
{
  "_id": "64f1a2b3c4d5e6f7g8h9i0j1",
  "username": "john_doe",
  "email": "john@example.com",
  "phone": "+1234567890",
  "password": "$2a$10$hashedpasswordhere",
  "role": "user",
  "rideHistory": ["64f1a2b3c4d5e6f7g8h9i0j2"]
}
```

**Captain Document**:
```json
{
  "_id": "64f1a2b3c4d5e6f7g8h9i0j3",
  "fullName": "Jane Smith",
  "email": "jane@example.com",
  "phone": "+1234567890",
  "status": "active",
  "vehicle": {
    "color": "White",
    "plate": "ABC123",
    "capacity": 4,
    "vehicleType": "car"
  },
  "location": {
    "type": "Point",
    "coordinates": [-122.4194, 37.7749]
  },
  "totalEarnings": 1250.50
}
```

## Authentication & Security

### Auth Method
JWT (JSON Web Tokens) with refresh token rotation

### Token Flow
1. User logs in → Server validates credentials
2. Server generates access token (short-lived) and refresh token (long-lived)
3. Access token sent in Authorization header for API calls
4. Refresh token stored in HTTP-only cookie
5. When access token expires, use refresh token to get new pair
6. On logout, blacklist the current access token

### Password Handling
- Passwords hashed with bcrypt (salt rounds: 10)
- Minimum length: 6 characters
- Stored as hashed strings in database

### Middleware Used
- **verifyJWT**: Validates JWT tokens on protected routes
- **roleAuth**: Role-based access control (user vs captain)
- **express-validator**: Input validation and sanitization
- **cors**: Cross-origin resource sharing configuration
- **cookie-parser**: Parse cookies for token storage

### Role-based Access Control
- **User Role**: Can book rides, view profile, ride history
- **Captain Role**: Can accept rides, update location, view earnings
- **Admin Role**: Planned for future platform management

## Real-time Features

### WebSocket Events

#### Connection Events
- **join**: User/Captain joins socket room
  - Payload: `{ userId: "string", userType: "user"|"captain" }`

#### Ride Events
- **new-ride**: New ride request sent to nearby captains
  - Payload: Ride object with user details
- **ride-confirmed**: Ride accepted by captain
  - Payload: Updated ride object
- **ride-started**: Ride begins with OTP verification
  - Payload: Ride object with OTP
- **ride-finished**: Ride completed
  - Payload: Completed ride object

#### Location Events
- **update-location-captain**: Captain location updates
  - Payload: `{ userId: "string", location: { coordinates: [lng, lat] } }`

### Event Flow
1. User creates ride → Server finds nearby captains → Emits "new-ride"
2. Captain accepts → Server notifies user → Emits "ride-confirmed"
3. Captain starts ride → Server notifies user → Emits "ride-started"
4. Captain finishes ride → Server notifies user → Emits "ride-finished"

## Setup & Installation

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or cloud instance)
- npm or yarn package manager
- Trueway API keys (for maps functionality)

### Backend Setup
1. Navigate to backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create `.env` file in backend root:
   ```env
   PORT=3000
   MONGODB_URI=mongodb://localhost:27017/uber
   ACCESS_TOKEN_SECRET=your_access_secret
   REFRESH_TOKEN_SECRET=your_refresh_secret
   RAPID_API_KEY=your_trueway_api_key
   RAPID_API_KEY_MATRIX=your_trueway_api_key
   RAPID_API_KEY_SUGGESTIONS=your_trueway_api_key
   ```

4. Start MongoDB service (if local)

5. Run development server:
   ```bash
   npm run dev
   ```

### Frontend Setup
1. Navigate to frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create `.env` file in frontend root:
   ```env
   VITE_BASE_URL=http://localhost:3000
   ```

4. Start development server:
   ```bash
   npm run dev
   ```

### Database Setup
1. Ensure MongoDB is running
2. Application will automatically create collections on first use
3. No manual schema migrations required (Mongoose handles schema)

### Running in Development
1. Start backend server (port 3000)
2. Start frontend server (Vite dev server, usually port 5173)
3. Open browser to frontend URL
4. Register as user and captain for testing

### Running in Production
1. Build frontend for production:
   ```bash
   cd frontend && npm run build
   ```

2. Set NODE_ENV=production in backend .env
3. Use process manager like PM2 for backend
4. Serve frontend build files with nginx/Apache
5. Configure HTTPS certificates
6. Set up MongoDB replica set for production

## Scripts

### Backend Scripts
- `npm run dev`: Start development server with nodemon

### Frontend Scripts
- `npm run dev`: Start Vite development server
- `npm run build`: Build for production
- `npm run lint`: Run ESLint
- `npm run preview`: Preview production build

## Deployment

### Deployment Readiness
- Environment variables properly configured
- HTTPS enabled for production
- CORS configured for frontend domain
- Database connection secured
- API keys secured in environment variables

### Environment-specific Configs
- **Development**: Local MongoDB, debug logging, CORS for localhost
- **Production**: Cloud MongoDB, error logging, CORS for production domain

### Known Deployment Issues
- Socket.io connection issues with HTTPS (ensure proper SSL configuration)
- CORS errors if frontend/backend domains don't match
- MongoDB connection timeouts in serverless environments
- File upload limits for profile images (multer configuration)

## Limitations & Known Issues

### Incomplete Features
- Payment gateway integration (Razorpay fields present but not fully implemented)
- Admin panel for platform management
- Push notifications for mobile apps
- Multi-language support
- Ride scheduling for future bookings

### Hardcoded Values
- Commission rate hardcoded at 10% in ride completion
- Base fares and per-km rates fixed in ride utilities
- Vehicle types limited to car, bike, auto

### Scalability Concerns
- No caching layer implemented (Redis planned)
- Single MongoDB instance (replica set recommended for production)
- No load balancing for multiple server instances
- Location-based queries may slow down with large captain base

## Future Improvements

### Technical Improvements
- Implement Redis for caching and session management
- Add comprehensive error logging and monitoring
- Implement rate limiting for API endpoints
- Add database indexing for better query performance
- Implement API versioning for backward compatibility

### Feature Enhancements
- Complete payment gateway integration
- Admin dashboard for platform management
- Push notifications for ride updates
- Ride scheduling and booking
- Multi-language support
- Driver rating and review system
- Emergency contact features
- In-app chat between rider and driver

### Performance Optimizations
- Implement pagination for ride history
- Add image compression for profile uploads
- Optimize location queries with geospatial indexing
- Implement background job processing for heavy tasks
- Add CDN for static asset delivery

## License & Author

### Project License
ISC License

### Author
Developed as a full-stack learning project. No specific author attribution in codebase.
