import json
from channels.generic.websocket import AsyncWebsocketConsumer
from .models import ChatSession, Message
from channels.db import database_sync_to_async
from django.contrib.auth import get_user_model
from .auth import verify_visitor_access, get_admin_user_from_jwt

User = get_user_model()

class BaseChatConsumer(AsyncWebsocketConsumer):
    async def connect_to_room(self, room_id):
        self.room_id = room_id
        self.room_group_name = f'chat_{self.room_id}'
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )
        await self.accept()
        
    async def chat_closed(self, event):
        await self.send(json.dumps({
            "type": "closed",
            "session_id": event["session_id"]
        }))
        await self.close(code=4004)
            
    async def disconnect(self, close_code):
        if hasattr(self, 'room_group_name'):
            await self.channel_layer.group_discard(
                self.room_group_name,
                self.channel_name
            )
        if close_code == 4004:
            pass
            
    async def receive(self, text_data):
        data = json.loads(text_data)
        message_content = data.get('message', '').strip()
        if not message_content:
            return
        
        msg_obj = await self.save_message(message_content)
        
        if msg_obj:
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    'type': 'chat_message',
                    'message': message_content,
                    'sender_type': self.sender_type,
                    'msg_id': str(msg_obj.id)
                }
            )
        
    @database_sync_to_async
    def save_message(self, content):
        try:
            session = ChatSession.objects.get(id=self.room_id, status__in=['waiting', 'active'])
            if session.status == 'waiting' and self.sender_type == 'admin':
                session.status = 'active'
                session.save(update_fields=['status'])
            return Message.objects.create(
                room=session, 
                sender_type=self.sender_type,
                sender_user=self.get_sender_user(),
                content=content
            )
        except ChatSession.DoesNotExist:
            return None
        
    def get_sender_user(self):
        return None
    
    async def chat_message(self, event):
        await self.send(text_data=json.dumps({
            'id': event['msg_id'],
            'message': event['message'],
            'sender_type': event['sender_type'],
        }))

    
class VisitorChatConsumer(BaseChatConsumer):
    async def connect(self):
        access_token = self.scope['url_route']['kwargs']['access_token']
        auth_data = await database_sync_to_async(verify_visitor_access)(access_token)
        if not auth_data or auth_data.get('type') != 'visitor':
            await self.close(code=4001)
            return

        self.sender_type = 'visitor'
        await self.connect_to_room(auth_data['room_id'])
        
        
class AdminChatConsumer(BaseChatConsumer):
    async def connect(self):
        jwt_token = self.scope['url_route']['kwargs']['access_token']
        room_id = self.scope['url_route']['kwargs']['room_id']
        user = await get_admin_user_from_jwt(jwt_token)
        
        if not user:
            await self.close(code=4003)
            return

        self.sender_type = 'admin'
        self.admin_user = user
        
        await self.connect_to_room(room_id)

    def get_sender_user(self):
        return self.admin_user

        