package com.purav.portfolio.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AchievementRequest(
        @NotBlank @Size(max = 180) String title,
        @Size(max = 150) String organization,
        @Size(max = 3000) String description,
        @Size(max = 50) String date,
        @Min(0) @Max(9999) Integer displayOrder
) {
}
