package com.purav.portfolio.dto;

public record AchievementDto(
        Long id,
        String title,
        String organization,
        String description,
        String date,
        int displayOrder
) {
}
