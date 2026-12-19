package com.purav.portfolio.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.csrf.CsrfTokenRequestHandler;

import java.util.function.Supplier;

/**
 * CSRF request handler for the cookie-backed SPA (double-submit pattern).
 *
 * <p>The token is exposed to JavaScript through {@code GET /api/csrf} and the readable
 * {@code XSRF-TOKEN} cookie, and must be echoed in the {@code X-XSRF-TOKEN} header on
 * state-changing requests. The token is never rendered into HTML, so BREACH-style
 * masking is unnecessary and the same raw token value is used for the cookie, the JSON
 * response and the request header.</p>
 */
public final class SpaCsrfTokenRequestHandler implements CsrfTokenRequestHandler {

    private final CsrfTokenRequestAttributeHandler delegate = new CsrfTokenRequestAttributeHandler();

    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response, Supplier<CsrfToken> csrfToken) {
        this.delegate.handle(request, response, csrfToken);
        // Force materialization of the deferred token so the XSRF-TOKEN cookie is always written.
        csrfToken.get();
    }

    @Override
    public String resolveCsrfTokenValue(HttpServletRequest request, CsrfToken csrfToken) {
        return this.delegate.resolveCsrfTokenValue(request, csrfToken);
    }
}
