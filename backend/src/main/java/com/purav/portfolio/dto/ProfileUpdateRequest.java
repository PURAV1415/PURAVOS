package com.purav.portfolio.dto;

import com.purav.portfolio.validation.ValidHttpUrl;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ProfileUpdateRequest(
        @NotBlank @Size(max = 120) String name,
        @NotBlank @Size(max = 160) String headline,
        @NotBlank @Size(max = 255) String identity,
        @NotBlank @Size(max = 500) String tagline,
        @NotBlank @Size(max = 500) String heroDescription,
        @NotBlank @Size(max = 1000) String philosophy,
        @NotBlank @Size(max = 5000) String aboutText,
        @NotBlank @Size(max = 200) String education,
        @NotBlank @Size(max = 120) String college,
        @NotBlank @Size(max = 120) String location,
        @NotBlank @Email @Size(max = 160) String email,
        @NotBlank @ValidHttpUrl @Size(max = 500) String githubUrl,
        @NotBlank @ValidHttpUrl @Size(max = 500) String linkedinUrl,
        @ValidHttpUrl @Size(max = 500) String photoUrl
) {
}
