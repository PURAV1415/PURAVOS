package com.purav.portfolio.security;

import org.junit.jupiter.api.Test;

import java.util.concurrent.atomic.AtomicLong;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LoginRateLimiterTest {

    private final AtomicLong now = new AtomicLong(1_000_000L);

    private LoginRateLimiter limiter(int maxFailuresPerClient, long clientWindowSeconds,
                                     int maxGlobalAttempts, long globalWindowSeconds) {
        return new LoginRateLimiter(maxFailuresPerClient, clientWindowSeconds,
                maxGlobalAttempts, globalWindowSeconds, now::get);
    }

    @Test
    void clientIsBlockedAfterFailureLimitAndRecoversWhenFailuresExpire() {
        LoginRateLimiter limiter = limiter(2, 60, 100, 60);

        assertThat(limiter.tryAcquire("203.0.113.10")).isZero();
        limiter.recordFailure("203.0.113.10");
        assertThat(limiter.tryAcquire("203.0.113.10")).isZero();
        limiter.recordFailure("203.0.113.10");

        // Limit reached: retry-after counts down as the oldest failure ages out.
        assertThat(limiter.tryAcquire("203.0.113.10")).isEqualTo(60);
        now.addAndGet(25_000L);
        assertThat(limiter.tryAcquire("203.0.113.10")).isEqualTo(35);
        now.addAndGet(35_000L);
        assertThat(limiter.tryAcquire("203.0.113.10")).isZero();
    }

    @Test
    void failuresAreTrackedPerClientSoOneAttackerCannotLockOutTheAdmin() {
        LoginRateLimiter limiter = limiter(1, 60, 100, 60);

        limiter.recordFailure("198.51.100.1");
        assertThat(limiter.tryAcquire("198.51.100.1")).isPositive();
        // A different client address (for example the real administrator) is unaffected.
        assertThat(limiter.tryAcquire("198.51.100.2")).isZero();
    }

    @Test
    void blockedClientRequestsDoNotConsumeTheGlobalBudget() {
        LoginRateLimiter limiter = limiter(1, 60, 2, 60);

        // First attempt from client A consumes one global slot, then fails and blocks A.
        assertThat(limiter.tryAcquire("198.51.100.1")).isZero();
        limiter.recordFailure("198.51.100.1");
        assertThat(limiter.tryAcquire("198.51.100.1")).isPositive();
        assertThat(limiter.tryAcquire("198.51.100.1")).isPositive();

        // Client B still gets the one remaining slot; client C is then over the global cap.
        assertThat(limiter.tryAcquire("198.51.100.2")).isZero();
        assertThat(limiter.tryAcquire("198.51.100.3")).isEqualTo(60);
    }

    @Test
    void globalBudgetCapsDistributedAttemptsAndRecoversAfterWindow() {
        LoginRateLimiter limiter = limiter(10, 60, 3, 30);

        for (int i = 1; i <= 3; i++) {
            assertThat(limiter.tryAcquire("198.51.100." + i)).isZero();
        }
        assertThat(limiter.tryAcquire("198.51.100.4")).isEqualTo(30);

        now.addAndGet(10_000L);
        assertThat(limiter.tryAcquire("198.51.100.5")).isEqualTo(20);
        now.addAndGet(20_000L);
        assertThat(limiter.tryAcquire("198.51.100.6")).isZero();
    }

    @Test
    void blankOrNullClientKeysShareTheUnknownBucket() {
        LoginRateLimiter limiter = limiter(1, 60, 100, 60);

        limiter.recordFailure(null);
        assertThat(limiter.tryAcquire("   ")).isPositive();
        assertThat(limiter.tryAcquire("unknown")).isPositive();
        assertThat(limiter.tryAcquire("198.51.100.9")).isZero();
    }

    @Test
    void resetClearsClientFailuresAndGlobalBudget() {
        LoginRateLimiter limiter = limiter(1, 60, 1, 60);

        assertThat(limiter.tryAcquire("198.51.100.1")).isZero(); // uses the single global slot
        limiter.recordFailure("198.51.100.1");                   // blocks that client address
        assertThat(limiter.tryAcquire("198.51.100.1")).isPositive(); // blocked by own failures
        assertThat(limiter.tryAcquire("198.51.100.2")).isPositive(); // blocked by global budget
        limiter.reset();

        assertThat(limiter.tryAcquire("198.51.100.1")).isZero();
        assertThat(limiter.tryAcquire("198.51.100.2")).isPositive();
    }

    @Test
    void invalidConfigurationFailsFast() {
        assertThatThrownBy(() -> limiter(0, 60, 10, 60))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("max-failures-per-client");
        assertThatThrownBy(() -> limiter(5, 0, 10, 60))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("client-window-seconds");
        assertThatThrownBy(() -> limiter(5, 60, 0, 60))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("max-attempts-global");
        assertThatThrownBy(() -> limiter(5, 60, 10, 0))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("global-window-seconds");
    }
}
