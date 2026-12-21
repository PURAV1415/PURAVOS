package com.purav.portfolio.controller.admin;

import com.purav.portfolio.config.OpenApiConfig;
import com.purav.portfolio.dto.AdminUserDto;
import com.purav.portfolio.dto.LoginRequest;
import com.purav.portfolio.dto.MessageResponse;
import com.purav.portfolio.service.AdminAuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/auth")
@Tag(name = "Admin – Authentication", description = "Session-based administrator authentication")
public class AdminAuthController {

    private final AdminAuthService adminAuthService;

    public AdminAuthController(AdminAuthService adminAuthService) {
        this.adminAuthService = adminAuthService;
    }

    @PostMapping("/login")
    @Operation(summary = "Log in and start an administrator session",
            description = "Requires a valid CSRF token in the X-XSRF-TOKEN header. On success a new "
                    + "PURAVOS_SESSION HttpOnly session cookie is issued and the CSRF token is rotated. "
                    + "Repeated failures from one client address or an instance-wide burst of attempts are "
                    + "temporarily throttled with 429 and a Retry-After header; limits expire automatically "
                    + "and never lock an account.")
    @SecurityRequirement(name = OpenApiConfig.CSRF_SCHEME)
    public AdminUserDto login(@Valid @RequestBody LoginRequest request,
                              HttpServletRequest httpRequest,
                              HttpServletResponse httpResponse) {
        return adminAuthService.login(request, httpRequest, httpResponse);
    }

    @PostMapping("/logout")
    @Operation(summary = "Invalidate the current administrator session")
    @SecurityRequirement(name = OpenApiConfig.CSRF_SCHEME)
    public MessageResponse logout(HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        adminAuthService.logout(httpRequest, httpResponse);
        return new MessageResponse("Logged out.");
    }

    @GetMapping("/me")
    @Operation(summary = "Get the currently authenticated administrator")
    @SecurityRequirement(name = OpenApiConfig.SESSION_SCHEME)
    public AdminUserDto me() {
        return adminAuthService.currentAdmin();
    }
}
