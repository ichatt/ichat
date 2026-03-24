from .models import ChatSession, Message
from ninja import Router, Schema
from typing import List, Optional
from accounts.api import AuthBearer
from .auth import create_room_session, generate_new_token
from datetime import datetime
from uuid import UUID
from ninja import Body
from django.db.models import OuterRef, Subquery
from django.shortcuts import get_object_or_404
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync
from django.http import JsonResponse

router = Router(tags=["Web Chat"])

def get_client_ip(request):
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        return x_forwarded_for.split(',')[0].strip()
    return request.META.get('REMOTE_ADDR', 'unknown')

class SessionsListSchema(Schema):
    id: Optional[UUID]
    visitor_name: Optional[str]
    visitor_email: Optional[str]
    visitor_ip: Optional[str]
    last_message: Optional[str] = None
    site: str
    status: str
    created_at: datetime

class ChatSessionSchemaIn(Schema):
    visitor_token: Optional[str] = None
    name: Optional[str] = None
    email: Optional[str] = None
    site: str

class ChatSessionSchemaOut(Schema):
    visitor_token: str
    access_token: str
    
    
@router.post("/sessions", auth=None, response=ChatSessionSchemaOut)
def create_chat_session(request, data: ChatSessionSchemaIn = Body(None)):
    if data and data.visitor_token:
        session = ChatSession.objects.filter(visitor_token=data.visitor_token).first()
        if session:
            return {
                "visitor_token": session.visitor_token,
                "access_token": generate_new_token(session.id)
            }

    visitor_token, access_token = create_room_session(site=data.site, 
                                            visitor_ip=get_client_ip(request),
                                            visitor_name=data.name,
                                            visitor_email=data.email)
    return {
        "visitor_token": visitor_token,
        "access_token": access_token
    }
    
@router.get("/get-sessions", auth=AuthBearer(), response=List[SessionsListSchema])
def get_chat_session(request):
    last_message_subquery = Message.objects.filter(
        room=OuterRef("id")
    ).order_by("-created_at").values("content")[:1]
    sessions = ChatSession.objects.annotate(
        last_message=Subquery(last_message_subquery)
    )
    return sessions

@router.post("/chat-sessions/{session_id}/close", auth=AuthBearer())
def close_chat_session(request, session_id: str):
    session = get_object_or_404(ChatSession, id=session_id)
    
    if session.status == "closed":
        return {"detail": "Session already closed"}
    
    session.status = "closed"
    session.save(update_fields=["status"])
    
    channel_layer = get_channel_layer()
    async_to_sync(channel_layer.group_send)(
        f"chat_{session.id}",
        {
            "type": "chat_closed",
            "session_id": str(session.id),
        }
    )
    
    return {"detail": "Chat session closed successfully"}

@router.get("/get-sessions/{session_id}/", auth=AuthBearer())
def get_session_messages(request, session_id: str):
    messages = Message.objects.filter(room=session_id).order_by('created_at').values(
        'id', 'sender_type', 'content', 'created_at'
    )
    return {'messages': list(messages)}






# @router.post("/replay", auth=None)
# def send_replay(request, data: MessageScheme):
#     if not data.visitor_id or not data.message:
#         return JsonResponse({"status": "error", "detail": "visitor_id and message are required."}, status=400)
    
#     try:
#         session = ChatSession.objects.get(visitor_id=data.visitor_id, is_active=True)
#     except ChatSession.DoesNotExist:
#         return JsonResponse({"status": "error", "detail": "Active session not found."}, status=404)
    
#     channel_layer = get_channel_layer()
    
#     async_to_sync(channel_layer.group_send)(
#         f'chat_{data.visitor_id}',
#         {
#             'type': 'chat_message',
#             'message': data.message,
#             'sender': data.sender,
#         }
#     )
    
#     Message.objects.create(session=session, sender=data.sender, content=data.message)
#     return JsonResponse({"status": "success", "message": "Admin message sent successfully."})

    
# @router.get("/get-messgae/{visitor_id}", auth=None, response=MessageScheme)
# def get_message(request, visitor_id):
#     session = ChatSession.objects.get(visitor_id=visitor_id)

#     message = Message.objects.filter(session=session).order_by('-id').first()

#     if not message:
#         return JsonResponse({"detail": "No message found"}, status=404)

#     return {
#         "visitor_id": visitor_id,
#         "message": message.content,
#         "sender": message.sender
#     }
