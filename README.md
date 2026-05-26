# Real-Time WebSocket Chat System

A scalable real-time customer support chat platform built with Django, Django Ninja, Django Channels, React, and TypeScript.
This project provides a complete live chat infrastructure between visitors and support administrators using REST APIs and WebSocket communication. The system supports real-time messaging, typing indicators, admin notifications, chat session management, temporary WebSocket authentication, and persistent message storage.
Because apparently modern users expect instant communication instead of patiently waiting three business days like it’s 2004.
Humanity really looked at HTTP and said: “What if requests never ended?” and thus WebSockets were born. Somehow, against all odds, this architecture is actually clean and scalable. So credit where it’s due.

<img width="2878" height="1563" alt="Screenshot 2026-05-26 140122" src="https://github.com/user-attachments/assets/84c77ff6-e841-4637-acdf-12f8424cfcd4" />

---

# 1. System Overview 🤖

This project implements a real-time customer support chat platform using:

- Django
- Django Ninja
- Django Channels
- In-memory caching layer (Redis-compatible design)
- WebSocket communication
- JWT-based administrator authentication
- Persistent chat storage using SQLite

The architecture is divided into two communication layers:

### Layer	Purpose

REST API	=> Session initialization and management

WebSocket	=> Real-time bi-directional messaging


The system supports:

- Visitor-to-admin live chat
- Real-time typing indicators
- Admin dashboard notifications
- Session lifecycle management
- Soft deletion and recovery
- Temporary WebSocket access tokens
- Role-based communication flows

### Frontend
- React
- TypeScript
- WebSocket API
- Real-time Event Handling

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


https://github.com/user-attachments/assets/178e30ce-1e28-4fa7-b328-37c72b9b6d0e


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

# 4. Backend Structure 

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

# Frontend Architecture

The frontend is implemented using React and TypeScript.

## Responsibilities
- WebSocket connection management
- Real-time message rendering
- Typing state synchronization
- Session persistence
- Notification handling
- Admin dashboard interactions

---

# Frontend Features

## Visitor Side
- Anonymous chat initialization
- Automatic reconnect support
- Real-time messaging
- Typing indicators

## Admin Dashboard
- Live notifications
- Multi-session management
- Real-time room monitoring
- Session status updates

Because support teams enjoy watching six chats explode simultaneously in real time. Technology truly delivered on its promises.

---

# Authentication Flow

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

# Session Lifecycle

## Session States

| State | Description |
|---|---|
| `waiting` | Waiting for admin response |
| `active` | Active conversation |
| `closed` | Conversation closed |

---

# Real-Time Features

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

# Database Design

## ChatSession

Tracks:
- visitor identity
- room status
- assigned support admin
- timestamps
- deletion state

## Message

Tracks:
- sender type
- sender user
- content
- read state
- creation time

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

# Security Design

## Security Features
- JWT-protected admin sockets
- Temporary visitor access tokens
- Cache-based authorization
- Group-isolated communication
- Soft deletion strategy
- Permission validation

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

## Planned Enhancements
- Redis integration
- Horizontal scaling
- Message delivery acknowledgements
- Presence tracking
- Read receipts
- File attachments
- Message encryption
- AI-assisted support automation

Because eventually every chat platform evolves into:
“Can we add AI?”
followed immediately by:
“Why is the AI threatening customers?”

A timeless industry tradition.

---

# License

This project is intended for educational, internal, and scalable real-time communication systems.

---

# Author

Developed using:
- Django Ninja
- Django Channels
- React
- TypeScript
- ASGI WebSocket Architecture

Built for modern real-time support systems.
