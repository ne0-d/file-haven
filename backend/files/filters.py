import django_filters
from .models import File

class FileFilter(django_filters.FilterSet):
    """
    Defines the query parameters for filtering the file list endpoint.
    - Connects query params like 'file_type' to the correct model fields.
    - Handles different lookup types (e.g., case-insensitive contains, greater/less than).
    """
    # Note: 'search' is handled by SearchFilter in the viewset, not here.
    file_type = django_filters.CharFilter(
        field_name='physical_file__file_type', 
        lookup_expr='exact' # Match MIME type exactly
    )
    min_size = django_filters.NumberFilter(
        field_name='physical_file__size', 
        lookup_expr='gte' # gte = greater than or equal to
    )
    max_size = django_filters.NumberFilter(
        field_name='physical_file__size', 
        lookup_expr='lte' # lte = less than or equal to
    )
    start_date = django_filters.IsoDateTimeFilter(
        field_name='uploaded_at', 
        lookup_expr='gte'
    )
    end_date = django_filters.IsoDateTimeFilter(
        field_name='uploaded_at', 
        lookup_expr='lte'
    )

    class Meta:
        model = File
        # These fields are mapped directly by the filter class
        fields = ['file_type', 'min_size', 'max_size', 'start_date', 'end_date']