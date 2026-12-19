package com.purav.portfolio.dto;

import com.purav.portfolio.entity.ExperienceType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ExperienceRequest(
        @NotBlank @Size(max = 150) String title,
        @Size(max = 150) String organization,
        @Size(max = 3000) String description,
        @Size(max = 20) String startDate,
        @Size(max = 20) String endDate,
        ExperienceType type,
        @Min(0) @Max(9999) Integer displayOrder
) {
}
