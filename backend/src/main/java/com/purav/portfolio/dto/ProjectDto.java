package com.purav.portfolio.dto;

import java.util.List;

public record ProjectDto(
        Long id,
        String name,
        String slug,
        String shortDescription,
        String fullDescription,
        String problemStatement,
        String personalContribution,
        List<String> technologies,
        String githubUrl,
        String demoUrl,
        String imageUrl,
        boolean featured,
        int displayOrder,
        boolean active
) {
}
