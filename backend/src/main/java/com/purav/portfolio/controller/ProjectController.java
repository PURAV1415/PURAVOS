package com.purav.portfolio.controller;

import com.purav.portfolio.dto.ProjectDto;
import com.purav.portfolio.service.ProjectService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/projects")
@Tag(name = "Projects", description = "Public projects")
public class ProjectController {

    private final ProjectService projectService;

    public ProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @GetMapping
    @Operation(summary = "List active projects in display order (PREEMINENT is always last)")
    public List<ProjectDto> getProjects() {
        return projectService.getPublicProjects();
    }

    @GetMapping("/{slug}")
    @Operation(summary = "Get a single active project by slug")
    public ProjectDto getProject(@PathVariable String slug) {
        return projectService.getPublicProjectBySlug(slug);
    }
}
