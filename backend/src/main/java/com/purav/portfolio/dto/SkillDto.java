package com.purav.portfolio.dto;

import com.purav.portfolio.entity.SkillCategory;

public record SkillDto(
        Long id,
        String name,
        SkillCategory category,
        String categoryLabel,
        int displayOrder,
        String icon,
        boolean active
) {
}
