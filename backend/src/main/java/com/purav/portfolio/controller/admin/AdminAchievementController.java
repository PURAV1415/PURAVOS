package com.purav.portfolio.controller.admin;

import com.purav.portfolio.config.OpenApiConfig;
import com.purav.portfolio.dto.AchievementDto;
import com.purav.portfolio.dto.AchievementRequest;
import com.purav.portfolio.service.AchievementService;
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
@RequestMapping("/api/admin/achievements")
@Tag(name = "Admin – Achievements")
@SecurityRequirement(name = OpenApiConfig.SESSION_SCHEME)
@SecurityRequirement(name = OpenApiConfig.CSRF_SCHEME)
public class AdminAchievementController {

    private final AchievementService achievementService;

    public AdminAchievementController(AchievementService achievementService) {
        this.achievementService = achievementService;
    }

    @GetMapping
    @Operation(summary = "List all achievements")
    public List<AchievementDto> list() {
        return achievementService.getAllAchievements();
    }

    @PostMapping
    @Operation(summary = "Create an achievement")
    public ResponseEntity<AchievementDto> create(@Valid @RequestBody AchievementRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(achievementService.createAchievement(request));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update an achievement")
    public AchievementDto update(@PathVariable Long id, @Valid @RequestBody AchievementRequest request) {
        return achievementService.updateAchievement(id, request);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete an achievement")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        achievementService.deleteAchievement(id);
        return ResponseEntity.noContent().build();
    }
}
