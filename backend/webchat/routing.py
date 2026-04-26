from django.urls import re_path
from . import consumers

websocket_urlpatterns = [
    re_path(r'ws/chat/visitor/(?P<access_token>[\w-]+)/$', consumers.VisitorChatConsumer.as_asgi()),
    re_path(r'ws/chat/admin/(?P<room_id>[^/]+)/(?P<access_token>[^/]+)/$', consumers.AdminChatConsumer.as_asgi()),
    re_path(r'ws/chat/notification/(?P<access_token>[^/]+)/$', consumers.AdminNotificationConsumer.as_asgi()),
]
