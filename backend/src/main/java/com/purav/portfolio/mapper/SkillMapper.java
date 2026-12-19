package com.purav.portfolio.mapper;

import com.purav.portfolio.dto.SkillDto;
import com.purav.portfolio.entity.Skill;
import org.springframework.stereotype.Component;

@Component
public class SkillMapper {

    public SkillDto toDto(Skill skill) {
        return new SkillDto(
                skill.getId(),
                skill.getName(),
                skill.getCategory(),
                skill.getCategory().getLabel(),
                skill.getDisplayOrder(),
                skill.getIcon(),
                skill.isActive()
        );
    }
}
