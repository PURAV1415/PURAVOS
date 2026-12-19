package com.purav.portfolio.controller.admin;

import com.purav.portfolio.config.OpenApiConfig;
import com.purav.portfolio.dto.PageResponse;
import com.purav.portfolio.dto.ProjectDto;
import com.purav.portfolio.dto.ProjectRequest;
import com.purav.portfolio.service.ProjectService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/projects")
@Tag(name = "Admin – Projects")
@SecurityRequirement(name = OpenApiConfig.SESSION_SCHEME)
@SecurityRequirement(name = OpenApiConfig.CSRF_SCHEME)
public class AdminProjectController {

    private final ProjectService projectService;

    public AdminProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @GetMapping
    @Operation(summary = "List all projects (including inactive) with pagination")
    public PageResponse<ProjectDto> list(@RequestParam(defaultValue = "0") int page,
                                         @RequestParam(defaultValue = "20") int size) {
        return projectService.getAdminProjects(page, size);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a project by id")
    public ProjectDto get(@PathVariable Long id) {
        return projectService.getAdminProject(id);
    }

    @PostMapping
    @Operation(summary = "Create a project")
    public ResponseEntity<ProjectDto> create(@Valid @RequestBody ProjectRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(projectService.createProject(request));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update a project")
    public ProjectDto update(@PathVariable Long id, @Valid @RequestBody ProjectRequest request) {
        return projectService.updateProject(id, request);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a project")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        projectService.deleteProject(id);
        return ResponseEntity.noContent().build();
    }
}
