package com.purav.portfolio.dto;

import java.time.Instant;

public record ContactMessageDto(
        Long id,
        String name,
        String email,
        String subject,
        String message,
        Instant createdAt,
        boolean read
) {
}
