package com.purav.portfolio.dto;

import com.purav.portfolio.entity.ExperienceType;

public record ExperienceDto(
        Long id,
        String title,
        String organization,
        String description,
        String startDate,
        String endDate,
        ExperienceType type,
        int displayOrder
) {
}
