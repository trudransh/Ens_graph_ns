from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import FriendRelationshipViewSet

router = DefaultRouter()
router.register(r"edges", FriendRelationshipViewSet, basename="edge")

urlpatterns = [
    path("", include(router.urls)),
]
