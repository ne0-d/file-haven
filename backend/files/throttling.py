import time
from django.conf import settings
from rest_framework.throttling import BaseThrottle
from django.core.cache import cache as default_cache

class ConfigurableBurstRateThrottle(BaseThrottle):
    """
    A custom throttle class that implements a fully configurable "X calls per N seconds"
    rate limit. The number of calls (X) and the time period in seconds (N) are
    read directly from the Django settings, which are in turn populated by
    environment variables.
    """
    cache = default_cache
    
    def __init__(self):
        # We don't need to do anything in init, the logic is in allow_request
        pass

    def allow_request(self, request, view):
        """
        Return `True` if the request should be allowed, `False` otherwise.
        """
        # Get configuration from Django settings
        self.num_requests = settings.API_THROTTLE_NUM_CALLS
        self.duration = settings.API_THROTTLE_PERIOD_SECONDS

        # Get the unique identifier for the user
        self.key = self.get_cache_key(request, view)
        if self.key is None:
            return True # Cannot throttle if we can't identify the user

        # Get the history of request timestamps from the cache
        self.history = self.cache.get(self.key, [])
        self.now = time.time()

        # Prune timestamps that are older than the configured duration
        while self.history and self.history[-1] <= self.now - self.duration:
            self.history.pop()

        # If the number of requests in the history is more than or equal to the limit, deny.
        if len(self.history) >= self.num_requests:
            return self.throttle_failure()

        # Otherwise, allow the request and update the history
        return self.throttle_success()

    def get_cache_key(self, request, view):
        """
        Use the 'UserId' header as the unique identifier for throttling.
        """
        ident = request.headers.get('UserId')
        if not ident:
            return None # Don't throttle if no user ID is provided
        
        # Use a prefix to avoid key collisions in the cache
        return f"throttle:configurable_burst:{ident}"

    def throttle_success(self):
        """
        Called when a request is allowed. Adds the current timestamp to the history.
        """
        self.history.insert(0, self.now)
        self.cache.set(self.key, self.history, self.duration)
        return True

    def throttle_failure(self):
        """
        Called when a request is denied.
        """
        return False

    def wait(self):
        """
        Optional: Returns the recommended number of seconds to wait.
        """
        if self.history:
            remaining_duration = self.duration - (self.now - self.history[-1])
            return remaining_duration
        return None