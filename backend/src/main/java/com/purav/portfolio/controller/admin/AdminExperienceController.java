package com.purav.portfolio.controller.admin;

import com.purav.portfolio.config.OpenApiConfig;
import com.purav.portfolio.dto.ExperienceDto;
import com.purav.portfolio.dto.ExperienceRequest;
import com.purav.portfolio.service.ExperienceService;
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
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/experience")
@Tag(name = "Admin – Experience")
@SecurityRequirement(name = OpenApiConfig.SESSION_SCHEME)
@SecurityRequirement(name = OpenApiConfig.CSRF_SCHEME)
public class AdminExperienceController {

    private final ExperienceService experienceService;

    public AdminExperienceController(ExperienceService experienceService) {
        this.experienceService = experienceService;
    }

    @GetMapping
    @Operation(summary = "List all experience entries")
    public List<ExperienceDto> list() {
        return experienceService.getAllExperiences();
    }

    @PostMapping
    @Operation(summary = "Create an experience entry")
    public ResponseEntity<ExperienceDto> create(@Valid @RequestBody ExperienceRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(experienceService.createExperience(request));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update an experience entry")
    public ExperienceDto update(@PathVariable Long id, @Valid @RequestBody ExperienceRequest request) {
        return experienceService.updateExperience(id, request);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete an experience entry")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        experienceService.deleteExperience(id);
        return ResponseEntity.noContent().build();
    }
}
