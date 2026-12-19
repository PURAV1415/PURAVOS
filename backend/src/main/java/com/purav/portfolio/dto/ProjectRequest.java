package com.purav.portfolio.dto;

import com.purav.portfolio.validation.ValidHttpUrl;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ProjectRequest(
        @NotBlank @Size(max = 120) String name,
        @NotBlank
        @Size(max = 120)
        @Pattern(regexp = "^[a-z0-9]+(?:-[a-z0-9]+)*$",
                message = "slug must contain only lowercase letters, numbers and single hyphens")
        String slug,
        @NotBlank @Size(max = 300) String shortDescription,
        @NotBlank @Size(max = 5000) String fullDescription,
        @Size(max = 3000) String problemStatement,
        @Size(max = 3000) String personalContribution,
        @Size(max = 30) List<@NotBlank @Size(max = 60) String> technologies,
        @ValidHttpUrl @Size(max = 500) String githubUrl,
        @ValidHttpUrl @Size(max = 500) String demoUrl,
        @ValidHttpUrl @Size(max = 500) String imageUrl,
        Boolean featured,
        @Min(0) @Max(9999) Integer displayOrder,
        Boolean active
) {
    public ProjectRequest {
        // allows @Valid style cascading on nested list elements
        technologies = technologies == null ? null : List.copyOf(technologies);
    }
}
