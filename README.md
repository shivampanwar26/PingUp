# PingUp

> A modern social network for sharing moments, building connections, and staying in the conversation.

PingUp is a full-stack social platform where people can publish posts, share 24-hour stories, discover other users, manage connection requests, and exchange real-time messages.

## Highlights

| | |
| --- | --- |
| **Social feed** | Create text and image posts, browse a personalized feed, and like posts. |
| **Stories** | Publish image, video, or text stories that automatically expire after 24 hours. |
| **Connections** | Discover people, follow users, and send or accept connection requests. |
| **Live chat** | Exchange text and image messages with Server-Sent Events (SSE) delivery. |
| **Profiles** | Update profile and cover images, view user profiles, and manage your network. |
| **Notifications** | Receive connection-request and unread-message email notifications. |

## Tech stack

| Layer | Tools |
| --- | --- |
| Client | React 19, Vite, React Router, Redux Toolkit, Tailwind CSS |
| Server | Node.js, Express 5, Mongoose |
| Authentication | Clerk |
| Database | MongoDB |
| Media | ImageKit + Multer |
| Background jobs | Inngest |
| Email | Nodemailer via Brevo SMTP |

## Project structure

```text
PingUp/
├── client/                 # React single-page application
│   ├── src/components/      # Feed, stories, profile, and messaging UI
│   ├── src/features/        # Redux slices
│   └── src/pages/           # Application routes
├── server/                 # Express API
│   ├── controllers/         # App business logic
│   ├── models/              # Mongoose schemas
│   ├── routes/              # API endpoints
│   ├── configs/             # Database, media, and mail clients
│   └── inngest/             # Event-driven background functions
└── README.md
```

## Getting started

### Prerequisites

- Node.js 18 or newer
- A MongoDB database
- A Clerk application
- An ImageKit account
- An Inngest account
- Brevo SMTP credentials (for email notifications)

### 1. Install dependencies

```bash
cd client
npm install

cd ../server
npm install
```

### 2. Configure environment variables

Create `client/.env`:

```env
VITE_CLERK_PUBLISHABLE_KEY=pk_test_your_clerk_publishable_key
VITE_BASEURL=http://localhost:4000
```

Create `server/.env`:

```env
PORT=4000
MONGO_URL=mongodb+srv://<username>:<password>@<cluster>
FRONTEND_URL=http://localhost:5173

IMAGEKIT_PUBLIC_KEY=your_imagekit_public_key
IMAGEKIT_PRIVATE_KEY=your_imagekit_private_key
IMAGEKIT_URL_ENDPOINT=https://ik.imagekit.io/your_imagekit_id

SMTP_USER=your_brevo_smtp_user
SMTP_PASS=your_brevo_smtp_password
SENDER_EMAIL=hello@example.com
```

Also configure Clerk webhooks to deliver user lifecycle events to the Inngest endpoint exposed by the server. PingUp listens for `clerk/user.created`, `clerk/user.updated`, and `clerk/user.delete` to keep the application database synchronized.

### 3. Start the app

Open two terminals:

```bash
# Terminal 1 — API
cd server
npm run server
```

```bash
# Terminal 2 — web app
cd client
npm run dev
```

The client is served by Vite (normally at `http://localhost:5173`) and the API runs on port `4000` by default.

## Available scripts

| Location | Command | Purpose |
| --- | --- | --- |
| `client` | `npm run dev` | Start the Vite development server |
| `client` | `npm run build` | Create a production build |
| `client` | `npm run lint` | Run ESLint |
| `client` | `npm run preview` | Preview the production build |
| `server` | `npm run server` | Start the API with Nodemon |
| `server` | `npm start` | Start the API with Node.js |

## API overview

All user, post, story, and message endpoints require a Clerk bearer token unless noted otherwise.

| Area | Base path | Examples |
| --- | --- | --- |
| Users | `/api/user` | profile data, discovery, follow/unfollow, connections |
| Posts | `/api/post` | create a post, retrieve feed, like a post |
| Stories | `/api/story` | create and retrieve stories |
| Messages | `/api/message` | send, retrieve, recent messages, SSE stream |
| Workflows | `/api/inngest` | Inngest function handler |

## Background workflows

Inngest powers work that should happen away from the request cycle:

- Synchronizing Clerk user creation, updates, and deletion with MongoDB
- Sending a connection-request email, then a reminder after 24 hours if it remains pending
- Removing stories 24 hours after publication
- Sending a daily unread-message email digest

## Deployment

Both `client` and `server` include Vercel configuration files. Deploy them as separate projects, then update the production environment variables:

- Set `VITE_BASEURL` to the deployed API URL.
- Set `FRONTEND_URL` to the deployed client URL.
- Add the deployed client URL to Clerk's allowed origins and the server's CORS configuration as needed.
- Configure your production webhook and Inngest event endpoints.

## License

This project is currently unlicensed. Add a license file before distributing or reusing it publicly.
