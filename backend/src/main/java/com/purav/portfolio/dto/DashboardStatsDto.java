package com.purav.portfolio.dto;

public record DashboardStatsDto(
        long totalProjects,
        long activeProjects,
        long totalSkills,
        long totalExperiences,
        long totalAchievements,
        long totalMessages,
        long unreadMessages
) {
}
