import uuid
from django.db import models
from django.contrib.auth import get_user_model

User = get_user_model()

class ChatSession(models.Model):
    ROOM_STATUS = [
        ('waiting', 'در انتظار پاسخ'),
        ('active', 'در حال گفتگو'),
        ('closed', 'بسته شده'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    visitor_token = models.CharField(max_length=92, unique=True, db_index=True)
    visitor_name = models.CharField(max_length=100, blank=True, null=True)
    visitor_email = models.EmailField(blank=True, null=True)
    visitor_ip = models.GenericIPAddressField(null=True, blank=True)
    assigned_admin = models.ForeignKey(
        User, 
        null=True, 
        blank=True, 
        on_delete=models.SET_NULL,
        related_name='assigned_rooms'
    )
    site = models.CharField(max_length=50, blank=True, null=True)
    status = models.CharField(max_length=20, choices=ROOM_STATUS, default='waiting')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    closed_at = models.DateTimeField(null=True, blank=True)
    deleted = models.BooleanField(default=False)
    
    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Session {self.visitor_name} - Status: {self.status}"

class Message(models.Model):
    SENDER_TYPE = [
        ('visitor', 'کاربر'),
        ('admin', 'ادمین'),
        ('system', 'سیستم'),
    ]
    
    room = models.ForeignKey(
        ChatSession, 
        on_delete=models.CASCADE, 
        related_name='messages'
    )
    sender_type = models.CharField(max_length=10, choices=SENDER_TYPE)
    sender_user = models.ForeignKey(
        User, 
        null=True, 
        blank=True, 
        on_delete=models.CASCADE
    )
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)
    
    class Meta:
        ordering = ['created_at']
    
    def to_dict(self):
        return {
            'id': str(self.id),
            'content': self.content,
            'sender_type': self.sender_type,
            'sender_name': self.sender_user.get_full_name() if self.sender_user else None,
            'created_at': self.created_at.isoformat(),
            'is_read': self.is_read,
    }
