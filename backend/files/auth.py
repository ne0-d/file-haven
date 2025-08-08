from rest_framework import authentication
from rest_framework import exceptions
from django.contrib.auth.models import User

class UserIdHeaderAuthentication(authentication.BaseAuthentication):
    def authenticate(self, request):
        user_id = request.headers.get('UserId')

        if not user_id:
            return None

        try:
            user, created = User.objects.get_or_create(username=user_id)
        except Exception as e:
            raise exceptions.AuthenticationFailed(f'Invalid user ID provided. Error: {e}')

        return (user, None)