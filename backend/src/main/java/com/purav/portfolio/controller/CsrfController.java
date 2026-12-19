package com.purav.portfolio.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Exposes the current CSRF token for the SPA. Reading the deferred token also makes
 * Spring Security write the XSRF-TOKEN cookie.
 */
@RestController
@RequestMapping("/api/csrf")
@Tag(name = "CSRF", description = "CSRF token bootstrap for the SPA")
public class CsrfController {

    @GetMapping
    @Operation(summary = "Get the CSRF token and header name")
    public Map<String, String> csrf(CsrfToken csrfToken) {
        return Map.of(
                "token", csrfToken.getToken(),
                "headerName", csrfToken.getHeaderName()
        );
    }
}
