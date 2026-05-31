# Real-Time Customer Support Chat Engine

[![Python](https://img.shields.io/badge/Python-3.10+-blue.svg)](https://www.python.org)
[![Django](https://img.shields.io/badge/Django-4.2+-green.svg)](https://docs.djangoproject.com)
[![Django Channels](https://img.shields.io/badge/Channels-Asynchronous-orange.svg)](https://channels.readthedocs.io)
[![Django Ninja](https://img.shields.io/badge/Ninja-Fast_API-red.svg)](https://django-ninja.rest-framework.com)
[![Redis Cache](https://img.shields.io/badge/Redis-Caching-darkred.svg)](https://redis.io)
[![React](https://img.shields.io/badge/React-18+-61DAFB.svg?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5+-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3+-38B2AC.svg?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![React Router](https://img.shields.io/badge/React_Router-Routing-CA4245.svg?logo=reactrouter&logoColor=white)](https://reactrouter.com)
[![Framer Motion](https://img.shields.io/badge/Framer_Motion-Animation-black.svg?logo=framer&logoColor=white)](https://www.framer.com/motion)
[![Axios](https://img.shields.io/badge/Axios-HTTP_Client-5A29E4.svg)](https://axios-http.com)
[![WebSocket](https://img.shields.io/badge/WebSocket-RealTime-orange.svg)](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket)


A scalable real-time customer support chat platform built with Django, Django Ninja, Django Channels, React, and TypeScript.
This project provides a complete live chat infrastructure between visitors and support administrators using REST APIs and WebSocket communication. The system supports real-time messaging, typing indicators, admin notifications, chat session management, temporary WebSocket authentication, and persistent message storage.
Because apparently modern users expect instant communication instead of patiently waiting three business days like it’s 2004.
Humanity really looked at HTTP and said: “What if requests never ended?” and thus WebSockets were born. Somehow, against all odds, this architecture is actually clean and scalable. So credit where it’s due.

<img width="2878" height="1563" alt="Screenshot 2026-05-26 140122" src="https://github.com/user-attachments/assets/84c77ff6-e841-4637-acdf-12f8424cfcd4" />

---

# 1. System Overview 🤖

This project implements a real-time customer support chat platform using:
### Backend
- Django
- Django Ninja
- Django Channels
- In-memory caching layer (Redis-compatible design)
- WebSocket communication
- JWT-based administrator authentication
- Persistent chat storage using SQLite

### Frontend
- React
- TypeScript
- React Router
- Tailwind CSS
- Framer Motion
- Axios
- Native WebSocket API
- LocalStorage-based session persistence
- Component-based UI architecture
- Debounced client-side search and filtering

The architecture is divided into two communication layers:

| Layer | Purpose |
|---|---|
| REST API | Session initialization and management |
| WebSocket | Real-time bi-directional messaging |
---

### Features 🚀

- Real-time visitor-to-admin communication
- WebSocket-based messaging
- Typing indicators
- Admin live notifications
- JWT-secured admin channels
- Temporary visitor access tokens
- Persistent chat sessions
- Session restore capability
- Chat room lifecycle management
- Soft delete and recovery system
- Online admin monitoring
- Multi-room support
- Group-based broadcasting architecture

---

# 2. System Architecture 🏗️

```text
Visitor Client (React + TypeScript)
        │
        ▼
 REST API (Django Ninja)
        │
        ├── SQLite Database
        ├── Cache Layer
        │
        ▼
 WebSocket Layer (Django Channels)
        │
        ├── Visitor Chat Rooms
        ├── Admin Chat Rooms
        ├── Notification Channels
        │
        ▼
 Support Dashboard
```

<img width="1536" height="1024" alt="image (3)" src="https://github.com/user-attachments/assets/082f3e60-9cb6-4258-a3e0-4a27b9f8d81d" />

---

# 3. Communication Flow


https://github.com/user-attachments/assets/31aee766-7a67-43a6-aa2b-073022757cda


## Phase 1: Session Initialization

The visitor creates a chat session through a REST API endpoint.

### Endpoint
```http
POST /sessions
```

### Responsibilities
- Generate visitor token
- Generate temporary WebSocket access token
- Create chat session record
- Store temporary authentication data in cache

---

## Phase 2: WebSocket Connection

The frontend establishes a WebSocket connection using the temporary access token.

### Visitor WebSocket
```text
/ws/chat/visitor/<access_token>/
```

### Admin WebSocket
```text
/ws/chat/admin/<room_id>/<jwt_token>/
```

### Notification WebSocket
```text
/ws/chat/notification/<jwt_token>/
```

---

## Phase 3: Real-Time Messaging

Once connected:

- Messages are broadcast to room groups
- Messages are persisted in the database
- Admin dashboards receive notifications
- Typing events are synchronized in real time

---

# 4. Backend Structure 🐍

## `auth.py`

Handles authentication and temporary access management.

### Responsibilities
- Visitor token generation
- Temporary WebSocket token generation
- Cache-based access validation
- JWT validation for admins
- Room session initialization

### Key Security Features
- Temporary WebSocket access tokens
- Cache-based session authorization
- JWT-protected admin access
- Role-based validation

---

## `consumers.py`

Implements all WebSocket consumers using Django Channels.

### Main Consumers

| Consumer | Purpose |
|---|---|
| `VisitorChatConsumer` | Visitor chat communication |
| `AdminChatConsumer` | Admin room communication |
| `AdminNotificationConsumer` | Live dashboard notifications |
| `BaseChatConsumer` | Shared WebSocket logic |

### Features
- Group-based broadcasting
- Typing indicators
- Real-time notifications
- Session state updates
- Async message handling
- Automatic room activation

---

## `models.py`

Defines database models for chat sessions and messages.

### ChatSession
Stores:
- visitor identity
- session state
- assigned admin
- metadata
- timestamps

### Message
Stores:
- sender information
- message content
- delivery state
- timestamps

---

## `routing.py`

Defines ASGI WebSocket routes.

### Routes
```python
ws/chat/visitor/<access_token>/
ws/chat/admin/<room_id>/<access_token>/
ws/chat/notification/<access_token>/
```

---

## `views.py`

REST API layer implemented using Django Ninja.

### Main APIs

| Endpoint | Purpose |
|---|---|
| `POST /sessions` | Create chat session |
| `GET /get-sessions` | Retrieve sessions |
| `GET /get-sessions/{id}` | Retrieve messages |
| `POST /chat-sessions/{id}/close` | Close session |
| `DELETE /chat-session/delete` | Soft delete session |
| `PATCH /chat-session/recovery` | Restore session |
| `GET /get-online-users` | Online admin statistics |

---

# 5. Frontend Architecture 📱

The frontend is built with React and TypeScript and provides two real-time interfaces:

- A visitor-facing chat widget
- An administrative support dashboard

It is responsible for session initialization, REST communication, WebSocket lifecycle management, live message rendering, typing state synchronization, local session persistence, and interactive dashboard operations.

## Frontend Stack

- React
- TypeScript
- React Router
- Tailwind CSS
- Framer Motion
- Axios
- Native WebSocket API
- LocalStorage

---

## Visitor Interface Features

- Anonymous chat session initialization
- Temporary token-based WebSocket connection
- Real-time message sending and receiving
- Typing indicator support
- Automatic reconnect handling
- Session restore after refresh
- Responsive chat widget UI

---

## Admin Dashboard Features

- Tab-based session filtering (`waiting`, `active`, `closed`)
- Live session list updates
- Real-time room selection and conversation rendering
- Real-time admin-to-visitor messaging
- Typing indicator visibility
- Unread / new message indicators
- Session close workflow
- Soft delete and recovery support
- Search across chat sessions
- Debounced client-side filtering
- Highlighted search matches in the session list
- Incremental list rendering / infinite scroll behavior

---

## Frontend Responsibilities

### REST Responsibilities
- Create visitor chat sessions
- Fetch chat session lists
- Fetch conversation history
- Close sessions
- Delete or restore sessions
- Retrieve online admin statistics

### WebSocket Responsibilities
- Connect visitors to temporary session channels
- Connect admins to room-specific chat channels
- Connect admins to live notification channels
- Receive and render real-time messages instantly
- Synchronize typing events between participants
- Update UI state on incoming events without page reload

---

## Frontend State and Persistence

The frontend maintains lightweight client-side persistence using `localStorage` for items such as:

- active chat session identifiers
- last received messages
- API key / access token references (development flow)
- session continuity after refresh

This helps preserve dashboard state and improve continuity during reconnect or refresh scenarios.

---

## Search and Session List UX

The admin dashboard includes a client-side search system designed to improve session navigation.

### Search capabilities
- Search by visitor name
- Search by visitor email
- Search by visitor IP
- Search by site
- Search by latest message preview

### UX behavior
- Debounced input handling
- Status-based filtering before search
- Highlighted matches in the session list
- Efficient rendering for larger chat lists

https://github.com/user-attachments/assets/703af774-707f-482e-b46a-784b37f4173f


---

# 6. Authentication Flow

## Visitor Authentication

Visitors use temporary WebSocket access tokens generated during session creation.

### Token Lifetime
```text
300 seconds (5 minutes)
```

### Purpose
- Prevent direct room access
- Reduce replay attack risks
- Secure WebSocket initialization

---

## Admin Authentication

Admins authenticate using JWT tokens.

### Validation
- JWT signature verification
- Staff/superuser validation
- Permission checks

---

# 7. Session Lifecycle

## Session States

| State | Description |
|---|---|
| `waiting` | Waiting for admin response |
| `active` | Active conversation |
| `closed` | Conversation closed |

---

# 8. Real-Time Features

## Typing Indicator

### Event Example
```json
{
  "type": "typing",
  "is_typing": true
}
```

---

## Notification System

Whenever a visitor sends a message:

- Admin dashboards receive instant alerts
- Notification previews are generated
- Room IDs are synchronized

---

# Scalability Considerations

Current implementation:
- SQLite database
- In-memory cache
- Single-node ASGI setup

Recommended production upgrades:

| Current | Recommended |
|---|---|
| SQLite | PostgreSQL |
| Local Cache | Redis |
| Single ASGI Worker | Daphne/Uvicorn Cluster |
| Local Channels Layer | Redis Channel Layer |

---
## Security Considerations
- Temporary visitor WebSocket tokens
- JWT-protected admin channels
- Role-based admin authorization
- Cache-backed access validation
- Session isolation per room
- Environment-based secret management
---
# Installation & Setup

## Frontend Setup
```bash
cd frontend
npm install
npm run dev
```


# Frontend Environment Variables
Create a .env file in the frontend directory and configure the required variables:
VITE_API_BASE_URL=http://127.0.0.1:8000
VITE_SOCKET_BASE_URL=ws://127.0.0.1:8000/ws

# Frontend Notes
VITE_API_BASE_URL is used for REST API requests
VITE_SOCKET_BASE_URL is used for WebSocket connections
Local development assumes the Django server is running locally

To run the project locally, first create and activate a Python virtual environment, then install all required dependencies using pip install -r requirements.txt. After installing the dependencies, run Django migrations to create the SQLite database using python manage.py migrate. The project also requires a Django SECRET_KEY, which should be stored inside a .env file instead of being hardcoded directly into the settings module, because apparently developers collectively decided environment variables are the adult way to hide panic-inducing secrets. You can generate a secure key using Django’s built-in utility:

```python
from django.core.management.utils import get_random_secret_key
print(get_random_secret_key())
```

Once the setup is complete, start the development server using:

       python manage.py migrate
       python manage.py runserver

For accessing the admin dashboard, use the following development credentials:

        Username: admin
        Password: adminadmin123!

Naturally, this password should never survive contact with a production server unless the goal is to turn your infrastructure into a public art installation for hackers.

---

# Example Message Flow

```text
1. Visitor creates session
2. Backend generates temporary token
3. Visitor opens WebSocket connection
4. Token validated through cache
5. Visitor joins room
6. Visitor sends message
7. Message saved to database
8. Notification broadcast to admins
9. Admin joins room
10. Real-time communication begins
11. Admin closes session
12. WebSocket disconnect event triggered
```

---

# Future Improvements

The platform architecture is designed with scalability and extensibility in mind, allowing future integration of advanced real-time communication features and distributed infrastructure components. Planned enhancements include Redis integration for shared state management and channel layers, horizontal scaling support for handling increased concurrent connections, message delivery acknowledgements, user presence tracking, read receipts, secure file attachments, end-to-end message encryption, and AI-assisted support automation.

These improvements aim to increase system reliability, scalability, and user experience while preparing the platform for production-grade workloads and enterprise-level support operations. The long-term objective is to transform the system from a basic real-time chat service into a fully distributed customer communication platform capable of intelligent automation and high-availability deployment scenarios. Because no chat platform remains “just a chat platform” for long. Eventually someone in a meeting says, “Can we add AI support?” and three weeks later the team is debugging why the assistant confidently invented refund policies at 3 AM. A remarkably stable pattern in software engineering history.

---

# License

This project is intended for educational, internal, and scalable real-time communication systems.
