package com.purav.portfolio.exception;

public class RateLimitExceededException extends RuntimeException {

    private final long retryAfterSeconds;

    public RateLimitExceededException(String message) {
        this(message, 0);
    }

    public RateLimitExceededException(String message, long retryAfterSeconds) {
        super(message);
        this.retryAfterSeconds = Math.max(0, retryAfterSeconds);
    }

    /** Seconds until the caller may retry, or {@code 0} when unknown. */
    public long getRetryAfterSeconds() {
        return retryAfterSeconds;
    }
}
