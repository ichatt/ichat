from django.shortcuts import render
from webchat.models import ChatSession
from accounts.models import UserProfile
from ninja import Router, Schema
from typing import Optional
from accounts.api import AuthBearer
from django.db.models import Count, Q

router = Router(tags=["Dashboard"])

class DashboardSchemaOut(Schema):
    open_sessions: int
    closed_sessions: int
    online_users:  int
    admins: int
    last_sessions: Optional[list] = None

@router.get("/information", response=DashboardSchemaOut, auth=AuthBearer())
def get_dashboard_info(request):
    session_stats = (
        ChatSession.objects.aggregate(
            open_sessions=Count('id', filter=Q(status='active')),
            closed_sessions=Count('id', filter=Q(status='closed')),
        )
    )
    
    last_sessions = list(
        ChatSession.objects.filter(status='waiting')
        .order_by('-created_at')[:5]
        .values('id', 'status', 'visitor_name', 'visitor_email', 'site', 'created_at')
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