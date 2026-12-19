package com.purav.portfolio.dto;

import com.purav.portfolio.entity.SkillCategory;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record SkillRequest(
        @NotBlank @Size(max = 80) String name,
        @NotNull SkillCategory category,
        @Size(max = 50) String icon,
        @Min(0) @Max(9999) Integer displayOrder,
        Boolean active
) {
}
