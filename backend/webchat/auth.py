import secrets
from django.core.cache import cache
from django.contrib.auth import get_user_model
from channels.db import database_sync_to_async
import jwt
from typing import Optional
from django.conf import settings

User = get_user_model()

def generate_visitor_token() -> str:
    return secrets.token_urlsafe(64)

def create_room_session(visitor_ip: Optional[str] = None, visitor_name: Optional[str] = None,
                        site: Optional[str] = None, 
                        visitor_email: Optional[str]=None) -> str:
    from .models import ChatSession
    visitor_token = generate_visitor_token()
    access_token = secrets.token_urlsafe(64)
    room = ChatSession.objects.create(
        visitor_token=visitor_token,
        visitor_name=visitor_name,
        visitor_email=visitor_email,
        visitor_ip=visitor_ip,
        site=site
    )
    cache.set(f'room_token:{visitor_token}', str(room.id), timeout=86400)
    cache.set(
        f'ws_access:{access_token}', 
        {'room_id': str(room.id), 'type': 'visitor'},
        timeout=300  
    )
    return visitor_token, access_token

def generate_new_token(room_id: str) -> str:
    access_token = secrets.token_urlsafe(64)
    cache.set(
        f'ws_access:{access_token}', 
        {'room_id': str(room_id), 'type': 'visitor'},
        timeout=300  
    )
    return access_token

def verify_visitor_access(access_token):
    data = cache.get(f'ws_access:{access_token}')
    if not data:
        return None
    return data 


def verify_admin_access(access_token, user):
    from .models import ChatSession
    data = cache.get(f'ws_access:{access_token}')
    if not data or data.get('type') != 'admin':
        return None
    
    room_id = data.get('room_id')
    try:
        room = ChatSession.objects.get(id=room_id, status__in=['waiting', 'active'])
        
        if not user.has_perm('chat.view_chatroom'):
            return None
            
        return {'room_id': room_id, 'room': room, 'user': user}
    except ChatSession.DoesNotExist:
        return None

@database_sync_to_async
def get_admin_user_from_jwt(token):
    try:
        payload = jwt.decode(
            token, 
            settings.SECRET_KEY, 
            algorithms=["HS256"]
        )
        user_id = payload.get("user_id")
        user = User.objects.select_related("profile").get(id=user_id)
        profile = str(user.profile.first_name + ' ' + user.profile.last_name)
        
        if not user.is_staff and not user.is_superuser:
            return None
            
        return user, profile
    
    except (jwt.ExpiredSignatureError, jwt.InvalidTokenError, User.DoesNotExist):
        return None