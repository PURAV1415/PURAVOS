package com.purav.portfolio.mapper;

import com.purav.portfolio.dto.ProjectDto;
import com.purav.portfolio.entity.Project;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class ProjectMapper {

    public ProjectDto toDto(Project project) {
        return new ProjectDto(
                project.getId(),
                project.getName(),
                project.getSlug(),
                project.getShortDescription(),
                project.getFullDescription(),
                project.getProblemStatement(),
                project.getPersonalContribution(),
                List.copyOf(project.getTechnologies()),
                project.getGithubUrl(),
                project.getDemoUrl(),
                project.getImageUrl(),
                project.isFeatured(),
                project.getDisplayOrder(),
                project.isActive()
        );
    }
}
