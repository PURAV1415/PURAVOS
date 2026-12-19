package com.purav.portfolio.controller.admin;

import com.purav.portfolio.config.OpenApiConfig;
import com.purav.portfolio.dto.DashboardStatsDto;
import com.purav.portfolio.service.DashboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/dashboard")
@Tag(name = "Admin – Dashboard")
@SecurityRequirement(name = OpenApiConfig.SESSION_SCHEME)
public class AdminDashboardController {

    private final DashboardService dashboardService;

    public AdminDashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/stats")
    @Operation(summary = "Get real-time portfolio statistics for the admin overview")
    public DashboardStatsDto getStats() {
        return dashboardService.getStats();
    }
}
