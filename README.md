# DevConnect

A full-stack social network built for developers. Users can create developer profiles, share posts, build professional connections, collaborate on projects, and communicate in real time.

**Live Demo:** [DevConnect](https://dev-connect-theta-taupe.vercel.app/)

**Backend:** [Render API](https://devconnect-o1py.onrender.com/)

**Repository:** [GitHub](https://github.com/Abhi-kumar23/DevConnect)

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Repository Structure](#repository-structure)
- [How the Application Works](#how-the-application-works)
- [Data Model](#data-model)
- [API Overview](#api-overview)
- [Real-Time Communication](#real-time-communication)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Docker Setup](#docker-setup)
- [Testing](#testing)
- [Load Testing](#load-testing)
- [CI/CD](#cicd)
- [Production Deployment](#production-deployment)
- [Troubleshooting](#troubleshooting)

---

## Overview

DevConnect is a full-stack developer networking platform built using the MERN stack.

The application consists of two main components:

| Component | Directory | Responsibility |
|---|---|---|
| Frontend | `client/` | React SPA, UI, routing, API integration and Socket.IO client |
| Backend | `server/` | Express REST API, authentication, MongoDB persistence and Socket.IO server |

The frontend communicates with the backend through HTTP APIs and WebSockets for real-time communication, online presence and typing indicators.

---

## Features

### Authentication and Security
- Email registration with OTP verification.
- Login using email/password or Google OAuth.
- JWT-based authentication with access and refresh tokens.
- HTTP-only cookie-based authentication.
- Refresh token rotation.
- Protected API routes and authorization middleware.
- Redis-backed rate limiting with in-memory fallback.

### Developer Profiles and Discovery
- Customizable developer profiles.
- Bio, skills, location, social links, avatar and cover photo.
- Public user profiles.
- Global search for users and content.

### Social Feed
- Create text and image posts.
- Public and connections-only post visibility.
- Like and comment functionality.
- Delete owned posts.
- Feed pagination.

### Connections
- Send, accept and reject connection requests.
- View pending requests.
- Discover connection suggestions.
- Maintain mutual connection relationships.

### Project Collaboration
- Create public and private projects.
- Add project descriptions and technology stacks.
- Submit join requests for private projects.
- Accept or reject membership requests.
- Project-specific group chat.

### Real-Time Messaging
- One-to-one messaging.
- Project group messaging.
- Online user tracking.
- Typing indicators.
- Socket.IO-based real-time events.

### Notifications
- In-app notifications.
- Read/unread notification states.
- Unread notification count.
- Mark notifications as read and clear notifications.

### User Interface
- Responsive desktop and mobile layouts.
- Protected routes.
- React Query for server-state management.
- Toast notifications and interactive UI components.

---

## Architecture

```mermaid
flowchart TB
    User[User / Browser]

    subgraph Frontend
        React[React 19 + Vite]
        Router[React Router]
        Query[TanStack React Query]
    end

    subgraph Backend
        Express[Express 5 REST API]
        Socket[Socket.IO Server]
        Auth[JWT Authentication]
        RateLimit[Rate Limiting]
    end

    subgraph Storage
        Mongo[(MongoDB)]
        Redis[(Redis)]
    end

    subgraph External Services
        Cloudinary[Cloudinary]
        Google[Google OAuth]
        Email[Email Service]
    end

    User --> React
    React --> Router
    React --> Query
    React -->|HTTP /api| Express
    React <-->|WebSocket| Socket

    Express --> Auth
    Express --> RateLimit
    Express --> Mongo
    RateLimit --> Redis
    Socket --> Mongo

    Express --> Cloudinary
    Express --> Google
    Express --> Email
```

### Deployment Architecture

- **Frontend:** Deployed on Vercel.
- **Backend:** Deployed on Render.
- **Database:** MongoDB Atlas.
- **Caching and rate limiting:** Redis.
- **Media storage:** Cloudinary.

Docker Compose is also available for running the application locally in containers.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite, React Router, TanStack React Query |
| Styling | Tailwind CSS |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose |
| Caching | Redis |
| Authentication | JWT, Google OAuth |
| Real-Time | Socket.IO |
| Media Storage | Cloudinary |
| Email | Nodemailer, Mailgen, Google APIs |
| Testing | Node.js Test Runner, Supertest, Vitest, React Testing Library |
| Load Testing | k6 |
| DevOps | Docker, Docker Compose, GitHub Actions |
| Deployment | Vercel, Render |

---

## Repository Structure

```text
DevConnect/
│
├── client/
│   ├── src/
│   │   ├── pages/
│   │   ├── components/
│   │   ├── context/
│   │   └── services/
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middlewares/
│   ├── models/
│   ├── routes/
│   ├── sockets/
│   ├── tests/
│   ├── utils/
│   ├── server.js
│   └── package.json
│
├── load/
│   └── k6/
│       ├── read-10-100.js
│       └── read-200.js
│
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── deploy-check.yml
│
├── docker-compose.yml
└── README.md
```

---

## How the Application Works

### Authentication Flow

1. A user registers with an email address.
2. An OTP is generated and sent for email verification.
3. After successful verification, the account becomes active.
4. Login generates access and refresh tokens.
5. The backend uses HTTP-only cookies for authentication.
6. Refresh token rotation supports session renewal.

### Authorization

Protected API routes use JWT authentication middleware.

The middleware validates the user's access token and attaches the authenticated user to the request.

### Media Uploads

- Multer handles incoming file uploads.
- Cloudinary stores uploaded images.
- Image URLs are saved in MongoDB.
- Temporary uploaded files are removed after processing.

### Rate Limiting

The backend uses rate limiting for API protection, with stricter limits on authentication and OTP endpoints.

Redis can be used to share rate-limit counters across multiple backend instances. Without Redis, the application falls back to in-memory rate limiting.

---

## Data Model

The application uses MongoDB with Mongoose models.

| Model | Responsibility |
|---|---|
| User | Authentication and account information |
| Profile | Developer profile information |
| Post | Social feed posts and visibility |
| Comment | Comments associated with posts |
| Like | Like relationships |
| Chat | One-to-one conversation metadata |
| Message | Chat messages |
| Project | Projects, members and visibility |
| ProjectGroupChat | Project group messages |
| Notification | In-app notifications |
| OTP | Email verification codes |

Database indexes are configured in `server/config/dbIndexes.js` to support application queries and improve data access efficiency.

---

## API Overview

Base URL: `/api`

Protected routes require valid authentication unless explicitly excluded.

| API Prefix | Responsibility |
|---|---|
| `/api/auth` | Registration, OTP, login, Google login, refresh and logout |
| `/api/profiles` | Profile management, image uploads and user search |
| `/api/posts` | Posts, feeds, likes, comments and deletion |
| `/api/projects` | Project creation, membership and project chat |
| `/api/connections` | Connection requests and connection management |
| `/api/chats` | Direct messages and chat management |
| `/api/search` | Global search |
| `/api/notifications` | Notifications, read status and unread count |

### Health Endpoint

```http
GET /health
```

Returns backend health information, including the deployed Git commit SHA when running on Render.

---

## Real-Time Communication

DevConnect uses Socket.IO for real-time communication.

**Server implementation:** `server/sockets/chatSocket.js`

| Event | Direction | Responsibility |
|---|---|---|
| `joinChat` | Client → Server | Join a validated one-to-one chat room |
| `joinProjectChat` | Client → Server | Join a project group chat |
| `typing` | Client → Server | Notify other users about typing |
| `stopTyping` | Client → Server | Stop typing notification |
| `onlineUsers` | Server → Client | Provide currently connected user IDs |

Message content is persisted through REST APIs, while Socket.IO handles real-time presence and typing events.

---

## Getting Started

### Prerequisites

- Node.js 20+
- npm
- MongoDB (local instance or MongoDB Atlas)
- Cloudinary account for image uploads
- Redis (optional)
- Docker and Docker Compose (optional)

### 1. Clone the Repository

```bash
git clone https://github.com/Abhi-kumar23/DevConnect.git

cd DevConnect
```

### 2. Configure Backend Environment

```bash
cp server/.env.example server/.env
```

Configure the required environment variables in `server/.env`.

### 3. Configure Frontend Environment

```bash
cp client/.env.example client/.env
```

Configure the frontend variables if required.

### 4. Install Dependencies

Backend:

```bash
cd server
npm install
```

Frontend, in a separate terminal:

```bash
cd client
npm install
```

### 5. Start the Application

Start the backend:

```bash
cd server
npm run dev
```

Start the frontend in another terminal:

```bash
cd client
npm run dev
```

Open:

```text
http://localhost:3000
```

Backend:

```text
http://localhost:8000
```

---

## Environment Variables

### Backend (`server/.env`)

Copy the example file:

```bash
cp server/.env.example server/.env
```

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | Backend port, defaults to `8000` |
| `NODE_ENV` | No | Application environment |
| `CLIENT_URL` | Yes* | Allowed frontend origins |
| `MONGO_URI` | Yes | MongoDB connection string |
| `REDIS_URL` | No | Redis connection string |
| `ACCESS_TOKEN_SECRET` | Yes | JWT access token secret |
| `REFRESH_TOKEN_SECRET` | Yes | JWT refresh token secret |
| `CLOUDINARY_*` | Yes | Cloudinary credentials |
| `GOOGLE_CLIENT_ID` | No | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | No | Google OAuth client secret |
| `GOOGLE_REFRESH_TOKEN` | No | Gmail API refresh token |
| `GOOGLE_USER_EMAIL` | No | Email sender address |

*Some variables are optional during local development but required for corresponding production features.

### Frontend (`client/.env`)

| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | No | Backend API URL |
| `VITE_SOCKET_URL` | No | Socket.IO server URL |
| `VITE_GOOGLE_CLIENT_ID` | No | Google OAuth client ID |

**Security:** Never commit `.env` files or expose private credentials. Use environment variables and platform secrets for production deployments.

---

## Docker Setup

DevConnect includes Dockerfiles and Docker Compose configuration for containerized development.

### Run the Full Stack

From the repository root:

```bash
cp server/.env.example server/.env
```

Configure the required environment variables, then run:

```bash
docker compose up -d --build
```

Open:

```text
http://localhost
```

### Run Only Infrastructure

To run MongoDB and Redis in Docker while developing the application locally:

```bash
docker compose up -d mongodb redis
```

Configure the backend connection strings accordingly.

---

## Testing

DevConnect includes automated backend and frontend tests.

### Backend Testing

**Tools:** Node.js `node:test`, Supertest and MongoDB Memory Server.

Run:

```bash
cd server
npm test
```

Current test results:

- 20 tests passed.
- 0 failed.

Coverage includes:
- Authentication and login validation.
- Protected routes and authorization.
- Post creation and deletion.
- Feed validation.
- Comment creation and deletion.
- Like toggling and concurrent like operations.
- Connection requests and acceptance.
- Health endpoint and CSRF protection.

### Frontend Testing

**Tools:** Vitest, jsdom and React Testing Library.

Run:

```bash
cd client
npm test
```

Current test results:

- 5 tests passed.
- 3 test files passed.

Tests cover login validation, post interactions and feed states.

### Additional Quality Checks

Frontend:

```bash
cd client

npm run lint
npm run build
```

Backend:

```bash
cd server

npm run check
npm test
```

---

## Load Testing

Load testing was performed using **k6** against the backend health endpoint (`GET /health`).

### Test: Up to 100 Virtual Users

| Metric | Result |
|---|---:|
| Maximum observed VUs | 99 |
| Total HTTP requests | 12,392 |
| HTTP request failures | 0% |
| p95 response time | 3.45 ms |
| Average response time | 1.60 ms |
| Duration | 4 minutes |

### Test: Up to 200 Virtual Users

| Metric | Result |
|---|---:|
| Maximum observed VUs | 199 |
| Total HTTP requests | 26,213 |
| HTTP request failures | 0% |
| p95 response time | 3.18 ms |
| Average response time | 1.51 ms |
| Duration | 4 minutes |

Both tests passed their configured k6 thresholds.

Run the 200-VU test locally:

```bash
BASE_URL=http://localhost:8000 k6 run load/k6/read-200.js
```

**Important:** These were local load tests against the lightweight `/health` endpoint. They do not establish that the complete application, authenticated APIs, database operations or production infrastructure can handle 200 concurrent active users.

---

## CI/CD

DevConnect uses GitHub Actions for continuous integration and deployment verification.

Workflow files:

```text
.github/workflows/
├── ci.yml
└── deploy-check.yml
```

### Continuous Integration

**Workflow:** `.github/workflows/ci.yml`

Triggered on:
- Pushes to `main`.
- Pull requests targeting `main`.

The workflow contains three jobs:

**1. Server Checks and Tests**
- Install dependencies using `npm ci`.
- Run backend syntax checks.
- Execute backend automated tests.

**2. Client Lint, Test and Build**
- Install frontend dependencies.
- Run ESLint.
- Execute frontend component tests.
- Generate the production build.

**3. Docker Build**
- Validate Docker Compose configuration.
- Build frontend and backend Docker images.
- Runs after the server and client jobs succeed.

### Continuous Deployment

The backend is configured for automatic deployment to Render when changes are pushed to `main`.

The frontend is deployed through Vercel.

### Deployment Smoke Test

**Workflow:** `.github/workflows/deploy-check.yml`

Triggered after successful completion of the CI workflow on `main`, with an option for manual execution.

The workflow:

1. Retrieves the expected Git commit SHA.
2. Polls the deployed backend health endpoint.
3. Reads the deployed commit SHA from the health response.
4. Compares the deployed SHA against the expected SHA.
5. Passes only when the deployed commit matches and the backend reports a successful health status.
6. Fails if verification does not succeed within the configured timeout.

The backend exposes the Render-provided `RENDER_GIT_COMMIT` environment variable through the `/health` endpoint for deployment verification.

---

## Production Deployment

| Component | Platform |
|---|---|
| Frontend | [Vercel](https://vercel.com/) |
| Backend | [Render](https://render.com/) |
| Database | MongoDB Atlas |
| Media | Cloudinary |
| Cache / Rate Limiting | Redis |

### Deployment URLs

- **Frontend:** https://dev-connect-theta-taupe.vercel.app/
- **Backend:** https://devconnect-o1py.onrender.com/
- **Health Check:** https://devconnect-o1py.onrender.com/health

### Production Considerations

- Use strong, unique JWT secrets.
- Configure correct CORS origins through `CLIENT_URL`.
- Use HTTPS for production communication.
- Configure email credentials for OTP delivery.
- Use managed MongoDB and Redis services where appropriate.
- Configure Cloudinary credentials for image uploads.
- Verify production environment variables after deployment.

---

## Troubleshooting

| Issue | Things to Check |
|---|---|
| CORS errors | Verify `CLIENT_URL` includes the exact frontend origin |
| 401 responses | Check token validity, refresh flow and JWT secrets |
| Image upload failures | Verify Cloudinary credentials and file size |
| Redis not connecting | Verify `REDIS_URL` and Redis availability |
| Socket.IO connection failures | Check `VITE_SOCKET_URL`, JWT and WebSocket configuration |
| Docker Compose build failures | Ensure `server/.env` exists and required variables are configured |
| OTP email not received | Check Google email configuration; development OTPs may appear in server logs |
| Deployment verification failure | Check Render deployment status and the `deployedCommit` field returned by `/health` |

---

## License

ISC License (see `server/package.json`).

---

## Contributing

Contributions, bug reports and suggestions are welcome.

Please open an issue or submit a pull request through the [GitHub repository](https://github.com/Abhi-kumar23/DevConnect).