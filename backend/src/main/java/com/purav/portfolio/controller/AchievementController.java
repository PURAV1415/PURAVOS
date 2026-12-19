package com.purav.portfolio.controller;

import com.purav.portfolio.dto.AchievementDto;
import com.purav.portfolio.service.AchievementService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/achievements")
@Tag(name = "Achievements", description = "Public achievements and awards")
public class AchievementController {

    private final AchievementService achievementService;

    public AchievementController(AchievementService achievementService) {
        this.achievementService = achievementService;
    }

    @GetMapping
    @Operation(summary = "List achievements in display order")
    public List<AchievementDto> getAchievements() {
        return achievementService.getAllAchievements();
    }
}
