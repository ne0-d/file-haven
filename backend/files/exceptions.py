from rest_framework.views import exception_handler
from rest_framework.exceptions import Throttled, ValidationError, APIException

class StorageQuotaExceeded(APIException):
    status_code = 429
    default_detail = 'Storage Quota Exceeded'
    default_code = 'quota_exceeded'


def custom_exception_handler(exc, context):
    """
    Custom exception handler to format error responses according to the API contract.
    """
    # Handle our custom exception first
    if isinstance(exc, StorageQuotaExceeded):
        response = exception_handler(exc, context)
        if response is not None:
            response.data = {'message': exc.detail}
        return response

    # Default handling for Throttled (Call Limit Reached)
    if isinstance(exc, Throttled):
        response = exception_handler(exc, context)
        if response is not None:
            response.data = {'message': 'Call Limit Reached'}
        return response

    # Get the default DRF response
    response = exception_handler(exc, context)
    
    # If DRF handled the exception, we can now modify its response data
    if response is not None:
        # The key for the error message in a DRF response is 'detail'
        # We will rename it to 'message' to match the API contract
        if 'detail' in response.data:
            response.data['message'] = response.data['detail']
            del response.data['detail']
            
            # Special case for the default throttle message
            if response.data['message'].startswith('Request was throttled.'):
                response.data['message'] = 'Call Limit Reached'

    # Return the response (either modified or None)
    return response