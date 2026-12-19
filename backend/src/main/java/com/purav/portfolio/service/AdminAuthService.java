package com.purav.portfolio.service;

import com.purav.portfolio.dto.AdminUserDto;
import com.purav.portfolio.dto.LoginRequest;
import com.purav.portfolio.entity.Admin;
import com.purav.portfolio.exception.ResourceNotFoundException;
import com.purav.portfolio.repository.AdminRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.stereotype.Service;

/**
 * Session-based administrator authentication. Successful login rotates the HTTP session
 * (session-fixation protection) and persists the SecurityContext in the session, which
 * the browser receives as an HttpOnly cookie.
 */
@Service
public class AdminAuthService {

    private final AuthenticationManager authenticationManager;
    private final AdminRepository adminRepository;
    private final CookieCsrfTokenRepository csrfTokenRepository;
    private final SecurityContextRepository securityContextRepository = new HttpSessionSecurityContextRepository();

    public AdminAuthService(AuthenticationManager authenticationManager,
                            AdminRepository adminRepository,
                            CookieCsrfTokenRepository csrfTokenRepository) {
        this.authenticationManager = authenticationManager;
        this.adminRepository = adminRepository;
        this.csrfTokenRepository = csrfTokenRepository;
    }

    public AdminUserDto login(LoginRequest request, HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        Authentication authentication = authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(request.username().trim(), request.password()));

        // Rotate any pre-login session to prevent session fixation.
        HttpSession existingSession = httpRequest.getSession(false);
        if (existingSession != null) {
            existingSession.invalidate();
        }
        httpRequest.getSession(true);

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, httpRequest, httpResponse);

        // Force the SPA to fetch a fresh CSRF token after authentication.
        csrfTokenRepository.saveToken(null, httpRequest, httpResponse);

        return toDto(loadAdmin(authentication.getName()));
    }

    public void logout(HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        SecurityContextHolder.clearContext();
        HttpSession session = httpRequest.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        csrfTokenRepository.saveToken(null, httpRequest, httpResponse);
    }

    public AdminUserDto currentAdmin() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {
            throw new AuthenticationCredentialsNotFoundException("Authentication is required.");
        }
        return toDto(loadAdmin(authentication.getName()));
    }

    private Admin loadAdmin(String username) {
        return adminRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Admin", username));
    }

    private AdminUserDto toDto(Admin admin) {
        return new AdminUserDto(admin.getId(), admin.getUsername(), admin.getRole());
    }
}
