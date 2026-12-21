package com.purav.portfolio.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    public static final String SESSION_SCHEME = "sessionAuth";
    public static final String CSRF_SCHEME = "csrfToken";

    @Bean
    public OpenAPI puravOsOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("PURAV.OS API")
                        .version("1.0.0")
                        .description("""
                                REST API for the PURAV.OS developer portfolio.

                                Public endpoints expose profile, skills, projects, experience, achievements
                                and accept contact messages. Admin endpoints require an authenticated session
                                (PURAVOS_SESSION HttpOnly cookie) created via POST /api/admin/auth/login and a
                                CSRF token (X-XSRF-TOKEN header) obtained from GET /api/csrf.
                                """)
                        .contact(new Contact().name("Purav M Asher").email("puravasher1415@gmail.com"))
                        .license(new License().name("MIT")))
                .components(new Components()
                        .addSecuritySchemes(SESSION_SCHEME, new SecurityScheme()
                                .type(SecurityScheme.Type.APIKEY)
                                .in(SecurityScheme.In.COOKIE)
                                .name("PURAVOS_SESSION")
                                .description("HttpOnly session cookie issued after admin login."))
                        .addSecuritySchemes(CSRF_SCHEME, new SecurityScheme()
                                .type(SecurityScheme.Type.APIKEY)
                                .in(SecurityScheme.In.HEADER)
                                .name("X-XSRF-TOKEN")
                                .description("CSRF token from GET /api/csrf. Required on admin mutations and login/logout.")));
    }
}
