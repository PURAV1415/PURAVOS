package com.purav.portfolio.mapper;

import com.purav.portfolio.dto.ExperienceDto;
import com.purav.portfolio.entity.Experience;
import org.springframework.stereotype.Component;

@Component
public class ExperienceMapper {

    public ExperienceDto toDto(Experience experience) {
        return new ExperienceDto(
                experience.getId(),
                experience.getTitle(),
                experience.getOrganization(),
                experience.getDescription(),
                experience.getStartDate(),
                experience.getEndDate(),
                experience.getType(),
                experience.getDisplayOrder()
        );
    }
}
