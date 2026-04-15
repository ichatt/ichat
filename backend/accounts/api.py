import jwt
from datetime import datetime, timedelta, timezone
from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from ninja import Schema
from ninja.security import HttpBearer
from ninja.errors import HttpError
from ninja import Router
from typing import Optional
from .models import BlacklistedToken
from ninja import Form, File
from ninja.files import UploadedFile
from ninja.responses import Response

router = Router(tags=['Auth'])

def create_jwt_token(user_id: int) -> str:
    expiration = datetime.now(timezone.utc) + timedelta(days=5)
    payload = {
        "user_id": user_id,
        "exp": expiration
    }
    token = jwt.encode(payload, settings.SECRET_KEY, algorithm="HS256")
    return token


class AuthBearer(HttpBearer):
    def authenticate(self, request, token):
        if BlacklistedToken.objects.filter(token=token).exists():
            raise HttpError(401, "Token has been revoked")
        try:
            payload = jwt.decode(
                token, 
                settings.SECRET_KEY, 
                algorithms=["HS256"]
            )
            user_id = payload.get("user_id")
            user = User.objects.get(id=user_id)
            return user
        except jwt.ExpiredSignatureError:
            raise HttpError(401, "Token has expired")
        except jwt.InvalidTokenError:
            raise HttpError(401, "Invalid token")
        except User.DoesNotExist:
            raise HttpError(401, "User not found")
        
class LoginSchema(Schema):
    username: str
    password: str

class TokenSchema(Schema):
    api_key: str
    token_type: str = "bearer"
    
class UserSchema(Schema):
    username: str
    first_name: str
    last_name: str
    email: str
    phone_number: Optional[str] = None
    company: Optional[str] = None
    avatar: Optional[str] = None


@router.post("/login", response=TokenSchema, auth=None)
def login(request, data: LoginSchema):
    user = authenticate(username=data.username, password=data.password)
    if user is None:
        raise HttpError(401, "Invalid credentials")
    if not user.is_active:
        raise HttpError(403, "User account is disabled")
    
    user.profile.status = "online"
    user.profile.save(update_fields=["status"])
    token = create_jwt_token(user.id)
    return Response({"api_key": token}, status=200)

@router.get("/profile", response=UserSchema, auth=AuthBearer())
def get_current_user(request):
    user = User.objects.select_related("profile").get(id=request.auth.id)
    return Response({
        "username": user.username,
        "first_name": user.profile.first_name,
        "last_name": user.profile.last_name,
        "email": user.email,
        "phone_number": user.profile.phone_number,
        "avatar": user.profile.avatar.url if user.profile.avatar else None,
        "company": user.profile.company,
        "status": user.profile.status}, status=200)
    
@router.patch("/profile/update", response=UserSchema, auth=AuthBearer())
def update_current_user(
        request,
        first_name: str = Form(None),
        last_name: str = Form(None),
        phone_number: str = Form(None),
        company: str = Form(None),
        status: str = Form(None),
        avatar: UploadedFile = File(None)
    ):   
    
    user = User.objects.select_related("profile").get(id=request.auth.id)
    profile = user.profile
    updates = {
        "first_name": first_name,
        "last_name": last_name,
        "phone_number": phone_number,
        "company": company,
        "status": status,
    }

    for field, value in updates.items():
        if value is not None:
            setattr(profile, field, value)
    if avatar:
        profile.avatar.save(avatar.name, avatar)

    profile.save()

    return Response({
        "username": user.username,
        "first_name": profile.first_name,
        "last_name": profile.last_name,
        "email": user.email,
        "phone_number": profile.phone_number,
        "avatar": profile.avatar.url if profile.avatar else None,
        "company": profile.company,
        "status": profile.status
    }, status=200)
    
@router.put("/profile/update/status", auth=AuthBearer())
def change_user_status(request):
    user = User.objects.select_related("profile").get(id=request.auth.id)
    profile = user.profile
    profile.status = 'offline' if profile.status == 'online' else 'online'
    profile.save(update_fields=['status'])
    return Response({"status": profile.status}, status=200)
    
@router.post("/logout", auth=AuthBearer())
def logout(request):
    token = request.headers.get("Authorization").split(" ")[1]
    user = User.objects.select_related("profile").get(id=request.auth.id)
    user.profile.status = "offline"
    user.profile.save(update_fields=["status"])
    BlacklistedToken.objects.create(token=token)
    return Response({"message": "Logged out successfully"}, status=200)