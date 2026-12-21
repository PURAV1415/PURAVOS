package com.purav.portfolio.service;

import com.purav.portfolio.dto.AdminUserDto;
import com.purav.portfolio.dto.LoginRequest;
import com.purav.portfolio.entity.Admin;
import com.purav.portfolio.exception.RateLimitExceededException;
import com.purav.portfolio.exception.ResourceNotFoundException;
import com.purav.portfolio.repository.AdminRepository;
import com.purav.portfolio.security.ClientIpResolver;
import com.purav.portfolio.security.LoginRateLimiter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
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
 *
 * <p>Login attempts are throttled by {@link LoginRateLimiter}: per client address and by
 * an instance-wide attempt budget. Limits apply before credential verification, are never
 * keyed by account name (so they cannot lock out the administrator) and expire
 * automatically. Unknown usernames and wrong passwords produce the same 401 response and
 * consume the same budget so the endpoint does not reveal whether an account exists.</p>
 */
@Service
public class AdminAuthService {

    private final AuthenticationManager authenticationManager;
    private final AdminRepository adminRepository;
    private final CookieCsrfTokenRepository csrfTokenRepository;
    private final LoginRateLimiter loginRateLimiter;
    private final ClientIpResolver clientIpResolver;
    private final SecurityContextRepository securityContextRepository = new HttpSessionSecurityContextRepository();

    public AdminAuthService(AuthenticationManager authenticationManager,
                            AdminRepository adminRepository,
                            CookieCsrfTokenRepository csrfTokenRepository,
                            LoginRateLimiter loginRateLimiter,
                            ClientIpResolver clientIpResolver) {
        this.authenticationManager = authenticationManager;
        this.adminRepository = adminRepository;
        this.csrfTokenRepository = csrfTokenRepository;
        this.loginRateLimiter = loginRateLimiter;
        this.clientIpResolver = clientIpResolver;
    }

    public AdminUserDto login(LoginRequest request, HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        String clientKey = clientIpResolver.resolve(httpRequest);
        long retryAfterSeconds = loginRateLimiter.tryAcquire(clientKey);
        if (retryAfterSeconds > 0) {
            throw new RateLimitExceededException(
                    "Too many sign-in attempts. Please try again later.", retryAfterSeconds);
        }

        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(request.username().trim(), request.password()));
        } catch (AuthenticationException ex) {
            // Wrong password and unknown username are counted identically so the limiter
            // cannot be used to enumerate accounts.
            loginRateLimiter.recordFailure(clientKey);
            throw ex;
        }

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
