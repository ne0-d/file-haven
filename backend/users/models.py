from django.db import models
from django.conf import settings
from django.contrib.auth.models import User
from django.db.models.signals import post_save
from django.dispatch import receiver

class UserProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    storage_limit = models.BigIntegerField(default=settings.USER_STORAGE_LIMIT_BYTES)
    storage_used = models.BigIntegerField(default=0)

    def __str__(self):
        return f"Profile for {self.user.username}"

# This signal ensures a UserProfile is created automatically for each new User.
@receiver(post_save, sender=User)
def create_user_profile(sender, instance, created, **kwargs):
    if created:
        UserProfile.objects.create(user=instance)