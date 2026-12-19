package com.purav.portfolio.controller.admin;

import com.purav.portfolio.config.OpenApiConfig;
import com.purav.portfolio.dto.ProfileDto;
import com.purav.portfolio.dto.ProfileUpdateRequest;
import com.purav.portfolio.service.ProfileService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/profile")
@Tag(name = "Admin – Profile")
@SecurityRequirement(name = OpenApiConfig.SESSION_SCHEME)
@SecurityRequirement(name = OpenApiConfig.CSRF_SCHEME)
public class AdminProfileController {

    private final ProfileService profileService;

    public AdminProfileController(ProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping
    @Operation(summary = "Get the profile for editing")
    public ProfileDto getProfile() {
        return profileService.getProfile();
    }

    @PutMapping
    @Operation(summary = "Update the profile")
    public ProfileDto updateProfile(@Valid @RequestBody ProfileUpdateRequest request) {
        return profileService.updateProfile(request);
    }
}
