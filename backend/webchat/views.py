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
from django.shortcuts import get_object_or_404
from ninja.responses import Response
from accounts.models import UserProfile
from ninja.pagination import paginate, PageNumberPagination
from django.db.models import Count, Q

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
    assigned_admin: Optional[str] = None
    site: str
    status: str
    created_at: datetime
    
    @staticmethod
    def resolve_assigned_admin(obj):
        return obj.assigned_admin.username if obj.assigned_admin else None

class ChatSessionSchemaIn(Schema):
    visitor_token: Optional[str] = None
    name: Optional[str] = None
    email: Optional[str] = None
    site: str

class ChatSessionSchemaOut(Schema):
    visitor_token: str
    access_token: str
    
class DeleteChatSessionsSchema(Schema):
    room_ids: List[str]
    
    
@router.post("/sessions", auth=None, response=ChatSessionSchemaOut)
def create_chat_session(request, data: ChatSessionSchemaIn = Body(None)):
    if data and data.visitor_token:
        session = ChatSession.objects.filter(visitor_token=data.visitor_token).first()
        if session:
            return Response({
                "visitor_token": session.visitor_token,
                "access_token": generate_new_token(session.id)}, status=201)

    visitor_token, access_token = create_room_session(site=data.site, 
                                            visitor_ip=get_client_ip(request),
                                            visitor_name=data.name,
                                            visitor_email=data.email)
    return Response({
        "visitor_token": visitor_token,
        "access_token": access_token}, status=200)

@router.get("/get-sessions", auth=AuthBearer(), response=List[SessionsListSchema])
def get_chat_session(request, deleted: Optional[bool] = None):
    last_message_subquery = Message.objects.filter(
        room=OuterRef("id"),
    ).order_by("-created_at").values("content")[:1]

    sessions = ChatSession.objects.annotate(
        last_message=Subquery(last_message_subquery)
    )
    
    if deleted == True:
        sessions = sessions.filter(deleted=True)
    else:
        sessions = sessions.filter(deleted=False)
        
    return sessions.order_by("-id")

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
    
    return Response({"detail": "Chat session closed successfully"}, status=200)

@router.get("/get-sessions/{session_id}/", auth=AuthBearer())
def get_session_messages(request, session_id: str):
    messages = Message.objects.filter(room=session_id).order_by('created_at').values(
        'id', 'sender_type', 'content', 'created_at'
    )
    return Response({'messages': list(messages)}, status=200)

@router.delete("/chat-session/delete", auth=AuthBearer())
def delete_chat_session(request, data: DeleteChatSessionsSchema):
    room_ids = list(set(data.room_ids))
    
    if not room_ids:
        return Response({"detail": "room_ids cannot be empty."}, status=400)
    
    chat_sessions = ChatSession.objects.filter(id__in=room_ids, deleted=False)
    found_ids = set(str(chat_session.id) for chat_session in chat_sessions)
    requested_ids = set(room_ids)
    not_found_or_already_deleted = list(requested_ids - found_ids)
    deleted_count = chat_sessions.update(deleted=True)
    
    return Response(
        {
            "detail": "Chat sessions deleted successfully.",
            "deleted_count": deleted_count,
            "not_found_or_already_deleted": not_found_or_already_deleted,
        },
        status=202,
    )
    
@router.patch("/chat-session/recovery", auth=AuthBearer())
def recovery_chat_session(request, room_id: str):
    chat_session = get_object_or_404(ChatSession, id=room_id, deleted=True)
    
    if not chat_session.deleted:
        return Response({"detail": "Chat session already active!"}, status=400)
    
    chat_session.deleted = False
    chat_session.save(update_fields=["deleted"])
    return Response({"detail": "Chat session restored successfully"}, status=200)

@router.get("/get-online-users", auth=None)
def get_online_users(request):
    online_users = (
        UserProfile.objects.aggregate(
            online_users=Count('id', filter=Q(status='online'))
        )
    )
    return Response(online_users, status=200)