from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import FileViewSet

# The router automatically generates URLs for the standard actions:
# GET /api/files/
# POST /api/files/
# GET /api/files/{id}/
# DELETE /api/files/{id}/
# It also creates URLs for custom @action decorated methods.
router = DefaultRouter()
router.register(r'files', FileViewSet, basename='file')

urlpatterns = [
    path('', include(router.urls)),
]