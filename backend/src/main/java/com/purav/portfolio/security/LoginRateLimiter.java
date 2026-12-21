package com.purav.portfolio.security;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.LongSupplier;

/**
 * In-memory brute-force protection for the administrator login endpoint.
 *
 * <p>Two independent limits are enforced for every backend instance:</p>
 * <ul>
 *   <li><strong>Per client address:</strong> at most {@code max-failures-per-client} failed
 *       logins in {@code client-window-seconds}. Once reached, further login requests from
 *       that address are rejected with {@code 429} and a {@code Retry-After} until the
 *       oldest failure leaves the sliding window. This is deliberately keyed by client
 *       address, never by account name, so an attacker cannot lock out the real
 *       administrator; it expires automatically and is not a permanent account lock.</li>
 *   <li><strong>Instance-wide attempt budget:</strong> at most
 *       {@code max-attempts-global} login requests in {@code global-window-seconds} across
 *       all client addresses, which caps password spraying from many addresses and the
 *       CPU spent on BCrypt verification. The budget recovers automatically as slots
 *       expire.</li>
 * </ul>
 *
 * <p>Unknown usernames and wrong passwords are recorded identically, and the limiter is
 * checked before credentials are verified so responses do not reveal whether an account
 * exists. State is held in memory and is <strong>per backend instance</strong>: it is reset
 * on restart and is not shared between instances. Multi-instance deployments need a
 * shared store (for example Redis) or edge/WAF rate limiting in addition to this class.</p>
 */
@Component
public class LoginRateLimiter {

    private static final Logger log = LoggerFactory.getLogger(LoginRateLimiter.class);

    /** Upper bound on tracked client buckets; stale buckets are pruned when exceeded. */
    private static final int MAX_TRACKED_CLIENTS = 10_000;

    private final ConcurrentHashMap<String, Deque<Long>> failuresByClient = new ConcurrentHashMap<>();
    private final Deque<Long> globalAttempts = new ArrayDeque<>();
    private final int maxFailuresPerClient;
    private final long clientWindowMillis;
    private final int maxGlobalAttempts;
    private final long globalWindowMillis;
    private final LongSupplier clock;

    @Autowired
    public LoginRateLimiter(
            @Value("${app.login.rate-limit.max-failures-per-client:5}") int maxFailuresPerClient,
            @Value("${app.login.rate-limit.client-window-seconds:900}") long clientWindowSeconds,
            @Value("${app.login.rate-limit.max-attempts-global:30}") int maxGlobalAttempts,
            @Value("${app.login.rate-limit.global-window-seconds:60}") long globalWindowSeconds) {
        this(maxFailuresPerClient, clientWindowSeconds, maxGlobalAttempts, globalWindowSeconds,
                System::currentTimeMillis);
    }

    LoginRateLimiter(int maxFailuresPerClient, long clientWindowSeconds,
                     int maxGlobalAttempts, long globalWindowSeconds, LongSupplier clock) {
        if (maxFailuresPerClient < 1) {
            throw new IllegalArgumentException("app.login.rate-limit.max-failures-per-client must be at least 1");
        }
        if (clientWindowSeconds < 1) {
            throw new IllegalArgumentException("app.login.rate-limit.client-window-seconds must be at least 1");
        }
        if (maxGlobalAttempts < 1) {
            throw new IllegalArgumentException("app.login.rate-limit.max-attempts-global must be at least 1");
        }
        if (globalWindowSeconds < 1) {
            throw new IllegalArgumentException("app.login.rate-limit.global-window-seconds must be at least 1");
        }
        this.maxFailuresPerClient = maxFailuresPerClient;
        this.clientWindowMillis = clientWindowSeconds * 1000L;
        this.maxGlobalAttempts = maxGlobalAttempts;
        this.globalWindowMillis = globalWindowSeconds * 1000L;
        this.clock = clock;
    }

    /**
     * Checks whether a login request may proceed and, if so, consumes one slot from the
     * instance-wide attempt budget.
     *
     * @param clientKey client address resolved by {@link ClientIpResolver}
     * @return {@code 0} when the request may proceed; otherwise the number of seconds to
     *         wait before retrying (the request was not counted against the global budget)
     */
    public long tryAcquire(String clientKey) {
        long now = clock.getAsLong();
        String key = normalizeKey(clientKey);
        synchronized (this) {
            long clientWait = checkClientFailures(key, now);
            if (clientWait > 0) {
                return clientWait;
            }

            pruneExpired(globalAttempts, now, globalWindowMillis);
            if (globalAttempts.size() >= maxGlobalAttempts) {
                return retryAfterSeconds(globalAttempts.peekFirst() + globalWindowMillis - now);
            }
            globalAttempts.addLast(now);
            if (globalAttempts.size() == maxGlobalAttempts) {
                log.warn("Admin login instance-wide budget reached ({} attempts in {}s); "
                                + "further attempts receive 429 until slots expire.",
                        maxGlobalAttempts, globalWindowMillis / 1000L);
            }
            return 0;
        }
    }

    /**
     * Records a failed authentication (wrong password or unknown username) for the client.
     * Failures never lock an account; they only throttle the offending client address
     * until they age out of the sliding window.
     */
    public void recordFailure(String clientKey) {
        long now = clock.getAsLong();
        String key = normalizeKey(clientKey);
        synchronized (this) {
            Deque<Long> failures = failuresByClient.computeIfAbsent(key, k -> new ArrayDeque<>());
            pruneExpired(failures, now, clientWindowMillis);
            failures.addLast(now);
            if (failures.size() == maxFailuresPerClient) {
                log.warn("Admin login failed {} times within {}s for client {}; throttling this client address "
                                + "for the remainder of the window (no account lockout).",
                        maxFailuresPerClient, clientWindowMillis / 1000L, key);
            }
            if (failuresByClient.size() > MAX_TRACKED_CLIENTS) {
                failuresByClient.entrySet().removeIf(entry -> {
                    Deque<Long> timestamps = entry.getValue();
                    pruneExpired(timestamps, now, clientWindowMillis);
                    return timestamps.isEmpty();
                });
            }
        }
    }

    /** Clears all limiter state. Intended for tests; not exposed over HTTP. */
    public void reset() {
        synchronized (this) {
            failuresByClient.clear();
            globalAttempts.clear();
        }
    }

    private long checkClientFailures(String key, long now) {
        Deque<Long> failures = failuresByClient.get(key);
        if (failures == null) {
            return 0;
        }
        pruneExpired(failures, now, clientWindowMillis);
        if (failures.isEmpty()) {
            failuresByClient.remove(key);
            return 0;
        }
        if (failures.size() >= maxFailuresPerClient) {
            return retryAfterSeconds(failures.peekFirst() + clientWindowMillis - now);
        }
        return 0;
    }

    private static void pruneExpired(Deque<Long> timestamps, long now, long windowMillis) {
        while (!timestamps.isEmpty() && now - timestamps.peekFirst() >= windowMillis) {
            timestamps.pollFirst();
        }
    }

    private static long retryAfterSeconds(long remainingMillis) {
        return Math.max(1L, (remainingMillis + 999L) / 1000L);
    }

    private static String normalizeKey(String clientKey) {
        return clientKey == null || clientKey.isBlank() ? "unknown" : clientKey.trim();
    }
}
