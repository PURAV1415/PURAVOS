package com.purav.portfolio.config;

import com.purav.portfolio.entity.Admin;
import com.purav.portfolio.repository.AdminRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

/**
 * One-time first-administrator bootstrap. Credentials come exclusively from the
 * environment (ADMIN_USERNAME / ADMIN_PASSWORD). If an administrator already exists
 * this runner does nothing, so managed accounts are never overwritten.
 */
@Component
public class AdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final AdminRepository adminRepository;
    private final PasswordEncoder passwordEncoder;
    private final String username;
    private final String password;

    public AdminBootstrap(AdminRepository adminRepository,
                          PasswordEncoder passwordEncoder,
                          @Value("${app.admin.bootstrap.username:}") String username,
                          @Value("${app.admin.bootstrap.password:}") String password) {
        this.adminRepository = adminRepository;
        this.passwordEncoder = passwordEncoder;
        this.username = username;
        this.password = password;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (adminRepository.count() > 0) {
            return;
        }
        if (username == null || username.isBlank() || password == null || password.isBlank()) {
            log.warn("No administrator account exists and ADMIN_USERNAME / ADMIN_PASSWORD are not set. "
                    + "Set both environment variables and restart to bootstrap the first administrator.");
            return;
        }
        String trimmedUsername = username.trim();
        if (!trimmedUsername.matches("[A-Za-z0-9._-]{3,60}")) {
            log.warn("ADMIN_USERNAME must be 3-60 characters and contain only letters, digits, '.', '_' or '-'. "
                    + "Administrator bootstrap skipped.");
            return;
        }
        if (password.length() < 10 || password.toLowerCase(Locale.ROOT).startsWith("change-me")) {
            log.warn("ADMIN_PASSWORD must be at least 10 characters long and must not use the example "
                    + "placeholder value. Administrator bootstrap skipped.");
            return;
        }
        adminRepository.save(new Admin(trimmedUsername, passwordEncoder.encode(password), "ADMIN"));
        log.info("Bootstrapped initial administrator account '{}'.", trimmedUsername);
    }
}
