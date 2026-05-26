# Real-Time Customer Support Chat Engine

[![Python](https://img.shields.io/badge/Python-3.10+-blue.svg)](https://www.python.org)
[![Django](https://img.shields.io/badge/Django-4.2+-green.svg)](https://docs.djangoproject.com)
[![Django Channels](https://img.shields.io/badge/Channels-Asynchronous-orange.svg)](https://channels.readthedocs.io)
[![Django Ninja](https://img.shields.io/badge/Ninja-Fast_API-red.svg)](https://django-ninja.rest-framework.com)
[![Database](https://img.shields.io/badge/Database-SQLite-lightgrey.svg)](https://www.sqlite.org)

An enterprise-grade, real-time customer support chat backend infrastructure. This system utilizes a hybrid architectural topology combining synchronous REST APIs for lifecycle/state management with asynchronous WebSockets for low-latency, real-time communication.

---

## 🏗️ System Architecture & Workflow

The platform completely decouples short-lived transactional database operations from persistent reactive event streams:

* **HTTP REST Framework (Django Ninja):** Manages synchronous operations including chat session initiation, historical message extraction, status mutations (closing rooms), and soft-deletion management.
* **Asynchronous WS Framework (Django Channels):** Orchestrates duplex real-time communication channels, handling chat text payloads, live typing indicators, and site-wide operational notifications routed to support agents.



---

## 🔒 Security & Connection Handshake Model

To bypass standard browser limitations with custom headers on WebSockets, the system utilizes an ephemeral ticket-exchange pattern backed by the unified Django Cache abstraction layer:

1.  **Token Generation:** Unauthenticated visitors issue a `POST` request to `/sessions`. The backend creates/verifies a session and issues a short-lived high-entropy access token via `secrets.token_urlsafe(64)`.
2.  **Cache Verification:** The token is cached with a 300-second (5 minutes) TTL mapping directly to the underlying Room ID inside the shared cache.
3.  **Handshake Authorization:** The client initializes a WebSocket connection containing the token in the URL parameter. The consumer pops the token from cache, performs state validation, and closes the ticket—preventing replay attacks.
4.  **Admin Protection:** Support agents are validated using symmetric JWT verification (`HS256`) checked against underlying user accounts (`is_staff`/`is_superuser`) combined with explicit permission matrix checks (`chat.view_chatroom`).

---

## 🚀 Scalability & Redis Migration Path

The project is currently configured to run seamlessly using **SQLite** for structural storage and **In-Memory Caching** for ticket handshakes. This ensures zero-dependency local development and fast onboarding.

### Zero-Code Shift to Production (Redis & PostgreSQL)
The architecture uses Django’s unified cache backend API (`cache.set` / `cache.get`). When moving to horizontal production scaling (multiple application instances), **no Python code changes are required**. You can transition to Redis and PostgreSQL simply by updating your `settings.py` network infrastructure targets:

```python
# Production Caching via Redis (Simply drop this into settings.py)
CACHES = {
    "default": {    
        "BACKEND": "django_redis.cache.RedisCache",
        "LOCATION": "redis://127.0.0.1:6379/1",
        "OPTIONS": {
            "CLIENT_CLASS": "django_redis.client.DefaultClient",
        }
    }
}
```


## 📡 WebSocket Routes & Core Protocols
Configured asynchronously over ASGI layers via regular expression matching:

```python
websocket_urlpatterns = [
    re_path(r'ws/chat/visitor/(?P<access_token>[\w-]+)/$', consumers.VisitorChatConsumer.as_asgi()),
    re_path(r'ws/chat/admin/(?P<room_id>[^/]+)/(?P<access_token>[^/]+)/$', consumers.AdminChatConsumer.as_asgi()),
    re_path(r'ws/chat/notification/(?P<access_token>[^/]+)/$', consumers.AdminNotificationConsumer.as_asgi()),
]
```

### Protocol Custom WebSocket Status Codes:
    4001 (Unauthorized Visitor): The supplied access token is invalid, expired, or missing in the caching layer.
    4003 (Unauthorized Admin): The supplied JWT failed cryptographic signature checks or the user lacks correct security groups.
    4004 (Forced Room Termination): Disconnection broadcasted by the system layer when an operative closes the thread via HTTP REST.

## 🌐 REST API Endpoints Specification
All HTTP endpoints are optimized with low-overhead queries. The dashboard summaries execute an isolated database Subquery with OuterRef annotations to append the newest message payload seamlessly on a single database pass, eliminating standard $N+1$ query overheads.