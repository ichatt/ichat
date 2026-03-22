from ninja_extra import NinjaExtraAPI
from accounts.api import router as auth_router
from webchat.views import router as webchat_router

api = NinjaExtraAPI(version='1.0.0')

api.add_router("/v1/auth", auth_router)
api.add_router("/v1/chat", webchat_router)