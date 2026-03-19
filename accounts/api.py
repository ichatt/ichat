import jwt
from datetime import datetime, timedelta, timezone
from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from ninja import NinjaAPI, Schema
from ninja.security import HttpBearer
from ninja.errors import HttpError
from ninja import Router
from django.http import JsonResponse

router = Router(tags=['Auth'])

class AuthBearer(HttpBearer):
    def authenticate(self, request, token):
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
    id: int
    username: str
    last_name: str
    first_name: str
    email: str
    
def create_jwt_token(user_id: int) -> str:
    expiration = datetime.now(timezone.utc) + timedelta(days=5)
    payload = {
        "user_id": user_id,
        "exp": expiration
    }
    token = jwt.encode(payload, settings.SECRET_KEY, algorithm="HS256")
    return token

@router.post("/login", response=TokenSchema, auth=None)
def login(request, data: LoginSchema):
    user = authenticate(username=data.username, password=data.password)
    if user is None:
        raise HttpError(401, "Invalid credentials")
    if not user.is_active:
        raise HttpError(403, "User account is disabled")
    
    token = create_jwt_token(user.id)
    return {"api_key": token}

@router.get("/me", response=UserSchema, auth=AuthBearer())
def get_current_user(request):
    user = User.objects.select_related("profile").get(id=request.auth.id)
    return JsonResponse(
        {
            "id": user.id,
            "username": user.username,
            "last_name": user.profile.last_name,
            "first_name": user.profile.first_name,
            "email": user.email
        }
    )