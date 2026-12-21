package com.purav.portfolio.config;

import com.purav.portfolio.entity.Admin;
import com.purav.portfolio.repository.AdminRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminBootstrapTest {

    @Mock
    private AdminRepository adminRepository;

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(4);

    @Test
    void existingAdministratorIsNeverOverwritten() {
        when(adminRepository.count()).thenReturn(1L);
        AdminBootstrap bootstrap = new AdminBootstrap(adminRepository, passwordEncoder, "purav_admin", "StrongPass#2026");

        bootstrap.run(new DefaultApplicationArguments());

        verify(adminRepository, never()).save(any());
    }

    @Test
    void missingCredentialsSkipBootstrap() {
        when(adminRepository.count()).thenReturn(0L);
        AdminBootstrap bootstrap = new AdminBootstrap(adminRepository, passwordEncoder, "  ", "");

        bootstrap.run(new DefaultApplicationArguments());

        verify(adminRepository, never()).save(any());
    }

    @Test
    void weakPasswordSkipsBootstrap() {
        when(adminRepository.count()).thenReturn(0L);
        AdminBootstrap bootstrap = new AdminBootstrap(adminRepository, passwordEncoder, "purav_admin", "short");

        bootstrap.run(new DefaultApplicationArguments());

        verify(adminRepository, never()).save(any());
    }

    @Test
    void invalidUsernameSkipsBootstrap() {
        when(adminRepository.count()).thenReturn(0L);
        AdminBootstrap bootstrap = new AdminBootstrap(adminRepository, passwordEncoder, "a b!", "StrongPass#2026");

        bootstrap.run(new DefaultApplicationArguments());

        verify(adminRepository, never()).save(any());
    }

    @Test
    void examplePlaceholderPasswordSkipsBootstrap() {
        when(adminRepository.count()).thenReturn(0L);
        AdminBootstrap bootstrap = new AdminBootstrap(adminRepository, passwordEncoder,
                "purav_admin", "change-me-admin-password");

        bootstrap.run(new DefaultApplicationArguments());

        verify(adminRepository, never()).save(any());
    }

    @Test
    void validCredentialsCreateBcryptHashedAdministrator() {
        when(adminRepository.count()).thenReturn(0L);
        AdminBootstrap bootstrap = new AdminBootstrap(adminRepository, passwordEncoder, " purav_admin ", "StrongPass#2026");

        bootstrap.run(new DefaultApplicationArguments());

        ArgumentCaptor<Admin> captor = ArgumentCaptor.forClass(Admin.class);
        verify(adminRepository).save(captor.capture());
        Admin saved = captor.getValue();
        assertThat(saved.getUsername()).isEqualTo("purav_admin");
        assertThat(saved.getRole()).isEqualTo("ADMIN");
        assertThat(saved.isEnabled()).isTrue();
        assertThat(saved.getPasswordHash()).isNotEqualTo("StrongPass#2026");
        assertThat(passwordEncoder.matches("StrongPass#2026", saved.getPasswordHash())).isTrue();
    }
}
