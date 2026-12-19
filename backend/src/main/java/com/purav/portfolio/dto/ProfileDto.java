package com.purav.portfolio.dto;

import java.time.Instant;

public record ProfileDto(
        Long id,
        String name,
        String headline,
        String identity,
        String tagline,
        String heroDescription,
        String philosophy,
        String aboutText,
        String education,
        String college,
        String location,
        String email,
        String githubUrl,
        String linkedinUrl,
        String photoUrl,
        Instant updatedAt
) {
}
