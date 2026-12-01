"""Response formats (Strategy): each one tells the prompt how the items will be answered."""

from app.response_formats.base import ResponseFormat
from app.response_formats.formats import NeutralFormat
from app.response_formats.registry import ResponseFormatInput, resolve_response_format

__all__ = ["NeutralFormat", "ResponseFormat", "ResponseFormatInput", "resolve_response_format"]
