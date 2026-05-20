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
        
    @database_sync_to_async
    def get_chat_session(self, id):
        room = ChatSession.objects.get(id=id)
        if room.status == 'closed':
            room.status = 'waiting'
            room.save(update_fields=['status'])
        
    async def handle_message(self, data):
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
                    'sender_name': self.sender_name,
                    'msg_id': str(msg_obj.id)
                }
            )
            
        if self.sender_type == 'visitor':
            await self.channel_layer.group_send(
                'admin_notifications',
                {
                    'type': 'send_notification',
                    'message': "پیام جدید از طرف بازدیدکننده",
                    'room_id': self.room_id,
                    'content': message_content[:50]
                }
            )
            
        if self.sender_type == 'visitor':
            await self.get_chat_session(self.room_id)
            
    async def handle_typing(self, data):
        is_typing = bool(data.get('is_typing', True))
        await self.channel_layer.group_send(
        self.room_group_name,
        {
            'type': 'chat_typing',
            'sender_type': self.sender_type,
            'is_typing': is_typing,
        }
    )   
        
    async def chat_closed(self, event):
        await self.send(json.dumps({
            "type": "closed",
            "session_id": event["session_id"]
        }))
        await self.close(code=4004)
            
    async def receive(self, text_data):
        data = json.loads(text_data)
        
        message_type = data.get('type')
        
        if message_type == 'typing':
            await self.handle_typing(data)
            return
        
        if message_type == 'message':
            await self.handle_message(data)
            
    @database_sync_to_async
    def save_message(self, content):
        try:
            session = ChatSession.objects.get(id=self.room_id)
            if session.status != 'active' and self.sender_type == 'admin':
                session.status = 'active'
                session.assigned_admin = self.admin_user
                session.save(update_fields=['status', 'assigned_admin'])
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
            'sender_name': event['sender_name']
        }))
        
    async def chat_typing(self, event):
        await self.send(text_data=json.dumps({
            'type': 'typing',
            'sender_type': event['sender_type'],
            'is_typing': event['is_typing'],
        }))
        
    async def disconnect(self, close_code):
        if hasattr(self, 'room_group_name'):
            await self.channel_layer.group_discard(
                self.room_group_name,
                self.channel_name
            )
        if close_code == 4004:
            pass

class VisitorChatConsumer(BaseChatConsumer):
    async def connect(self):
        access_token = self.scope['url_route']['kwargs']['access_token']
        auth_data = await database_sync_to_async(verify_visitor_access)(access_token)
        if not auth_data or auth_data.get('type') != 'visitor':
            await self.close(code=4001)
            return

        self.sender_type = 'visitor'
        self.sender_name = 'visitor'
        await self.connect_to_room(auth_data['room_id'])
        
        
class AdminChatConsumer(BaseChatConsumer):
    async def connect(self):
        jwt_token = self.scope['url_route']['kwargs']['access_token']
        room_id = self.scope['url_route']['kwargs']['room_id']
        user, profile= await get_admin_user_from_jwt(jwt_token)
        
        if not user:
            await self.close(code=4003)
            return

        self.sender_type = 'admin'
        self.admin_user = user
        self.sender_name = profile
        await self.connect_to_room(room_id)

    def get_sender_user(self):
        return self.admin_user 

class AdminNotificationConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        jwt_token = self.scope['url_route']['kwargs']['access_token']
        self.group_name = 'admin_notifications'
        user, profile= await get_admin_user_from_jwt(jwt_token)
        
        if not user:
            await self.close(code=4003)
            return
        
        await self.channel_layer.group_add(
            self.group_name,
            self.channel_name
        )
        await self.accept()
        
    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(
            self.group_name,
            self.channel_name
        )
    
    async def send_notification(self, event):
        await self.send(text_data=json.dumps({
            'type': 'notification',
            'message': event['message'],
            'room_id': event['room_id'],
            'content': event['content']
        }))