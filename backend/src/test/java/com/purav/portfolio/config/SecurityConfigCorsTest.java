package com.purav.portfolio.config;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SecurityConfigCorsTest {

    @Test
    void parsesExplicitOriginsAndNormalizesWhitespaceAndTrailingSlashes() {
        List<String> origins = SecurityConfig.parseAllowedOrigins(
                " https://portfolio.example.com/ , http://localhost:5173 , https://portfolio.example.com ");

        assertThat(origins).containsExactly("https://portfolio.example.com", "http://localhost:5173");
    }

    @Test
    void rejectsWildcardAndEmptyConfiguration() {
        assertThatThrownBy(() -> SecurityConfig.parseAllowedOrigins("*"))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("wildcards");
        assertThatThrownBy(() -> SecurityConfig.parseAllowedOrigins("https://*.example.com"))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("wildcards");
        assertThatThrownBy(() -> SecurityConfig.parseAllowedOrigins("  ,  "))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("at least one");
    }

    @Test
    void rejectsPlaceholdersPathsQueriesAndNonHttpSchemes() {
        assertThatThrownBy(() -> SecurityConfig.parseAllowedOrigins("https://<your-frontend-domain>"))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("invalid origin");
        assertThatThrownBy(() -> SecurityConfig.parseAllowedOrigins("https://example.com/app"))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("without paths");
        assertThatThrownBy(() -> SecurityConfig.parseAllowedOrigins("https://example.com?x=1"))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> SecurityConfig.parseAllowedOrigins("ftp://example.com"))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> SecurityConfig.parseAllowedOrigins("null"))
                .isInstanceOf(IllegalStateException.class);
    }
}
