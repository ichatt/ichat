from django.shortcuts import render
from webchat.models import ChatSession, Message
from accounts.models import UserProfile
from ninja import Router, Schema
from typing import List, Optional
from accounts.api import AuthBearer
from django.db.models import Count, Q
from django.db.models import OuterRef, Subquery

router = Router(tags=["Dashboard"])

class DashboardSchemaOut(Schema):
    open_sessions: int
    closed_sessions: int
    online_users:  int
    admins: int
    last_sessions: Optional[list] = None

class AdminsListSchemaOut(Schema):
    fullname: str
    email: Optional[str] = None
    avatar: Optional[str] = None
    status: str

@router.get("/information", response=DashboardSchemaOut, auth=AuthBearer())
def get_dashboard_info(request):
    session_stats = (
        ChatSession.objects.aggregate(
            open_sessions=Count('id', filter=Q(status='active')),
            closed_sessions=Count('id', filter=Q(status='closed')),
        )
    )
    
    last_message_subquery = Message.objects.filter(room=OuterRef('id')).order_by('-created_at').values('content')[:1]
    last_sessions = list(
        ChatSession.objects.annotate(last_message=Subquery(last_message_subquery))
        .filter(status='waiting', deleted=False)
        .order_by('-created_at')[:5]
        .values('id', 'status', 'visitor_name', 'visitor_email', 'last_message', 'site', 'created_at')
    )
    
    user_stats = (
        UserProfile.objects.aggregate(
            online_users=Count('id', filter=Q(status='online')),
            all_users=Count('id')
            )
    )
        
    return DashboardSchemaOut(
        open_sessions=session_stats['open_sessions'],
        closed_sessions=session_stats['closed_sessions'],
        online_users=user_stats['online_users'],
        admins=user_stats['all_users'],
        last_sessions = last_sessions
    )
    
    
@router.get("/users", response=list[AdminsListSchemaOut], auth=AuthBearer())
def get_all_admins(request):
    users = UserProfile.objects.select_related('user').all()
    return [
        AdminsListSchemaOut(
            fullname=f'{u.first_name} {u.last_name}',
            email=u.user.email,
            avatar=u.avatar.url if u.avatar else None,
            status=u.status
        )
        for u in users
    ]
    