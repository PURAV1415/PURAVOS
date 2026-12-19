package com.purav.portfolio.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;

/**
 * Returns a JSON 403 response. CSRF failures get a distinct message so the SPA can
 * refresh its token and retry the request once.
 */
@Component
public class RestAccessDeniedHandler implements AccessDeniedHandler {

    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response,
                       AccessDeniedException accessDeniedException) throws IOException {
        boolean csrfFailure = accessDeniedException instanceof CsrfException;
        response.setStatus(HttpServletResponse.SC_FORBIDDEN);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        String message = csrfFailure
                ? "Invalid or missing CSRF token."
                : "You do not have permission to access this resource.";
        String body = "{\"timestamp\":\"" + Instant.now() + "\",\"status\":403,\"error\":\"Forbidden\","
                + "\"message\":\"" + message + "\","
                + "\"path\":\"" + JsonEscaper.escape(request.getRequestURI()) + "\"}";
        response.getWriter().write(body);
    }
}
