"""Domain errors mapped to clean HTTP responses."""

from __future__ import annotations


class AppError(Exception):
    status_code = 500
    code = "internal_error"

    def __init__(self, message: str, *, code: str | None = None, status_code: int | None = None):
        super().__init__(message)
        self.message = message
        if code:
            self.code = code
        if status_code:
            self.status_code = status_code


class LLMNotConfiguredError(AppError):
    status_code = 503
    code = "llm_not_configured"

    def __init__(self) -> None:
        super().__init__(
            "The AI model is not configured on the server. Set GROQ_API_KEY in the .env file and restart."
        )


class LLMUnavailableError(AppError):
    status_code = 502
    code = "llm_unavailable"


class NotFoundError(AppError):
    status_code = 404
    code = "not_found"


class ValidationError(AppError):
    status_code = 422
    code = "invalid_input"


class RateLimitError(AppError):
    status_code = 429
    code = "rate_limited"
