package com.purav.portfolio.validation;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

class HttpUrlValidatorTest {

    private final HttpUrlValidator validator = new HttpUrlValidator();

    @ParameterizedTest
    @ValueSource(strings = {
            "https://github.com/PURAV1415",
            "http://localhost:8080/api",
            "https://www.linkedin.com/in/purav-m-asher-8807b9325/",
            "https://example.com/path?query=1#fragment"
    })
    void acceptsAbsoluteHttpAndHttpsUrls(String url) {
        assertThat(validator.isValid(url, null)).isTrue();
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "javascript:alert(1)",
            "data:text/html;base64,PHNjcmlwdD4=",
            "ftp://example.com/file",
            "https://",
            "not a url",
            "https://example.com/has space",
            "//example.com/no-scheme",
            "file:///etc/passwd"
    })
    void rejectsUnsafeOrMalformedUrls(String url) {
        assertThat(validator.isValid(url, null)).isFalse();
    }

    @Test
    void acceptsNullAndBlankBecauseFieldsAreOptional() {
        assertThat(validator.isValid(null, null)).isTrue();
        assertThat(validator.isValid("", null)).isTrue();
        assertThat(validator.isValid("   ", null)).isTrue();
    }
}
