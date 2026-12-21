package com.purav.portfolio.controller;

import com.jayway.jsonpath.JsonPath;
import com.purav.portfolio.security.LoginRateLimiter;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * End-to-end tests for admin login throttling through the real security filter chain,
 * using small limits so brute-force, account-enumeration and distributed-attempt
 * scenarios can be exercised quickly.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "app.login.rate-limit.max-failures-per-client=3",
        "app.login.rate-limit.client-window-seconds=60",
        "app.login.rate-limit.max-attempts-global=5",
        "app.login.rate-limit.global-window-seconds=60"
})
class LoginRateLimitIntegrationTest {

    private static final String ADMIN_USERNAME = "testadmin";
    private static final String ADMIN_PASSWORD = "TestAdmin#2026";

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private LoginRateLimiter loginRateLimiter;

    @BeforeEach
    void resetLimiter() {
        loginRateLimiter.reset();
    }

    private record CsrfPair(String token, Cookie cookie) {
    }

    private CsrfPair fetchCsrf() throws Exception {
        MvcResult result = mockMvc.perform(get("/api/csrf"))
                .andExpect(status().isOk())
                .andReturn();
        String token = JsonPath.read(result.getResponse().getContentAsString(), "$.token");
        Cookie cookie = result.getResponse().getCookie("XSRF-TOKEN");
        assertThat(cookie).isNotNull();
        return new CsrfPair(token, cookie);
    }

    private ResultActions attemptLogin(String clientIp, String username, String password) throws Exception {
        CsrfPair csrf = fetchCsrf();
        return mockMvc.perform(post("/api/admin/auth/login")
                .with(request -> {
                    request.setRemoteAddr(clientIp);
                    return request;
                })
                .cookie(csrf.cookie())
                .header("X-XSRF-TOKEN", csrf.token())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}"));
    }

    @Test
    void perClientFailureLimitReturns429WithRetryAfterAndDoesNotLockOtherClients() throws Exception {
        String attackerIp = "198.51.100.10";

        for (int i = 0; i < 3; i++) {
            attemptLogin(attackerIp, ADMIN_USERNAME, "wrong-password")
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.message").value("Invalid username or password."));
        }

        // Even the correct password is rejected from the throttled address, without a session.
        MvcResult blocked = attemptLogin(attackerIp, ADMIN_USERNAME, ADMIN_PASSWORD)
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string("Retry-After", org.hamcrest.Matchers.matchesPattern("\\d+")))
                .andExpect(jsonPath("$.status").value(429))
                .andExpect(jsonPath("$.message").value("Too many sign-in attempts. Please try again later."))
                .andReturn();
        assertThat(blocked.getResponse().getHeader("Retry-After")).isNotNull();
        assertThat(Long.parseLong(blocked.getResponse().getHeader("Retry-After"))).isBetween(1L, 60L);
        assertThat(blocked.getRequest().getSession(false)).isNull();

        // Other client addresses are unaffected: the account itself is not locked out.
        attemptLogin("198.51.100.11", ADMIN_USERNAME, ADMIN_PASSWORD)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value(ADMIN_USERNAME));
    }

    @Test
    void unknownUsernameIsIndistinguishableFromWrongPasswordAndCountsTowardTheLimit() throws Exception {
        String unknownUserIp = "203.0.113.20";
        String wrongPasswordIp = "203.0.113.21";

        attemptLogin(unknownUserIp, "no-such-admin", "whatever-password")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.error").value("Unauthorized"))
                .andExpect(jsonPath("$.message").value("Invalid username or password."));
        attemptLogin(wrongPasswordIp, ADMIN_USERNAME, "wrong-password")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.error").value("Unauthorized"))
                .andExpect(jsonPath("$.message").value("Invalid username or password."));

        // Two more failures for unknown usernames reach the per-client limit of 3.
        attemptLogin(unknownUserIp, "another-ghost", "whatever-password")
                .andExpect(status().isUnauthorized());
        attemptLogin(unknownUserIp, "another-ghost", "whatever-password")
                .andExpect(status().isUnauthorized());

        // The fourth attempt from that address is throttled before credential verification.
        attemptLogin(unknownUserIp, ADMIN_USERNAME, ADMIN_PASSWORD)
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"));
    }

    @Test
    void globalBudgetCapsDistributedAttemptsAcrossManyClientAddresses() throws Exception {
        // Five failed attempts from five different addresses exhaust the instance-wide
        // budget of 5 attempts per window.
        for (int i = 1; i <= 5; i++) {
            attemptLogin("192.0.2." + i, ADMIN_USERNAME, "wrong-password")
                    .andExpect(status().isUnauthorized());
        }

        // A sixth address is throttled even with valid credentials: this is a temporary,
        // self-expiring budget, not an account lockout.
        MvcResult blocked = attemptLogin("192.0.2.6", ADMIN_USERNAME, ADMIN_PASSWORD)
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string("Retry-After", org.hamcrest.Matchers.matchesPattern("\\d+")))
                .andExpect(jsonPath("$.message").value("Too many sign-in attempts. Please try again later."))
                .andReturn();
        assertThat(Long.parseLong(blocked.getResponse().getHeader("Retry-After"))).isBetween(1L, 60L);
        assertThat(blocked.getRequest().getSession(false)).isNull();
    }

    @Test
    void successfulLoginsFromDistinctClientsConsumeTheGlobalBudgetToo() throws Exception {
        for (int i = 1; i <= 5; i++) {
            attemptLogin("192.0.2." + (20 + i), ADMIN_USERNAME, ADMIN_PASSWORD)
                    .andExpect(status().isOk());
        }

        attemptLogin("192.0.2.30", ADMIN_USERNAME, ADMIN_PASSWORD)
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"));
    }
}
