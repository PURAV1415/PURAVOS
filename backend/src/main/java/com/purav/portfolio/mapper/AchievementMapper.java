package com.purav.portfolio.mapper;

import com.purav.portfolio.dto.AchievementDto;
import com.purav.portfolio.entity.Achievement;
import org.springframework.stereotype.Component;

@Component
public class AchievementMapper {

    public AchievementDto toDto(Achievement achievement) {
        return new AchievementDto(
                achievement.getId(),
                achievement.getTitle(),
                achievement.getOrganization(),
                achievement.getDescription(),
                achievement.getDate(),
                achievement.getDisplayOrder()
        );
    }
}
