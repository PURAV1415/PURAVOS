package com.purav.portfolio.controller;

import com.jayway.jsonpath.JsonPath;
import com.purav.portfolio.entity.ContactMessage;
import com.purav.portfolio.repository.ContactMessageRepository;
import com.purav.portfolio.security.LoginRateLimiter;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.cache.CacheManager;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * End-to-end security and CRUD tests for the admin API using the real Spring Security
 * filter chain: session cookie authentication, CSRF double-submit protection, role
 * authorization and validation.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class AdminSecurityIntegrationTest {

    private static final String ADMIN_USERNAME = "testadmin";
    private static final String ADMIN_PASSWORD = "TestAdmin#2026";

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ContactMessageRepository contactMessageRepository;
    @Autowired
    private CacheManager cacheManager;
    @Autowired
    private LoginRateLimiter loginRateLimiter;

    @BeforeEach
    void clearCaches() {
        loginRateLimiter.reset();
        cacheManager.getCacheNames().forEach(name -> {
            var cache = cacheManager.getCache(name);
            if (cache != null) {
                cache.clear();
            }
        });
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    private record CsrfPair(String token, Cookie cookie) {
    }

    private record AdminSession(MockHttpSession session, String csrfToken, Cookie csrfCookie) {
    }

    private CsrfPair fetchCsrf(MockHttpSession session) throws Exception {
        MockHttpServletRequestBuilder request = get("/api/csrf");
        if (session != null) {
            request.session(session);
        }
        MvcResult result = mockMvc.perform(request)
                .andExpect(status().isOk())
                .andReturn();
        String token = JsonPath.read(result.getResponse().getContentAsString(), "$.token");
        Cookie cookie = result.getResponse().getCookie("XSRF-TOKEN");
        assertThat(cookie).isNotNull();
        return new CsrfPair(token, cookie);
    }

    private MockHttpServletRequestBuilder withCsrf(MockHttpServletRequestBuilder builder, CsrfPair csrf) {
        return builder.cookie(csrf.cookie()).header("X-XSRF-TOKEN", csrf.token());
    }

    private MockHttpServletRequestBuilder asAdmin(MockHttpServletRequestBuilder builder, AdminSession admin) {
        return builder.session(admin.session())
                .cookie(admin.csrfCookie())
                .header("X-XSRF-TOKEN", admin.csrfToken())
                .contentType(MediaType.APPLICATION_JSON);
    }

    private MockHttpSession login() throws Exception {
        CsrfPair csrf = fetchCsrf(null);
        MvcResult result = mockMvc.perform(withCsrf(post("/api/admin/auth/login"), csrf)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(credentials(ADMIN_USERNAME, ADMIN_PASSWORD)))
                .andExpect(status().isOk())
                .andReturn();
        MockHttpSession session = (MockHttpSession) result.getRequest().getSession(false);
        assertThat(session).isNotNull();
        return session;
    }

    private AdminSession loginAsAdmin() throws Exception {
        MockHttpSession session = login();
        CsrfPair csrf = fetchCsrf(session);
        return new AdminSession(session, csrf.token(), csrf.cookie());
    }

    private String credentials(String username, String password) {
        return "{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}";
    }

    private String newProjectJson(String name, String slug) {
        return """
                {
                  "name": "%s",
                  "slug": "%s",
                  "shortDescription": "Short description for the test project.",
                  "fullDescription": "Full description for the test project.",
                  "problemStatement": "A real problem statement.",
                  "personalContribution": "Built the backend and frontend.",
                  "technologies": ["Java", "Spring Boot", "MySQL"],
                  "githubUrl": "https://github.com/PURAV1415/example-project",
                  "demoUrl": "https://example.com/demo",
                  "imageUrl": "",
                  "featured": true,
                  "displayOrder": 0,
                  "active": true
                }
                """.formatted(name, slug);
    }

    // ------------------------------------------------------------------
    // Authentication
    // ------------------------------------------------------------------

    @Test
    void loginWithValidCredentialsCreatesAuthenticatedSession() throws Exception {
        CsrfPair csrf = fetchCsrf(null);
        MvcResult login = mockMvc.perform(withCsrf(post("/api/admin/auth/login"), csrf)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(credentials(ADMIN_USERNAME, ADMIN_PASSWORD)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value(ADMIN_USERNAME))
                .andExpect(jsonPath("$.role").value("ADMIN"))
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.password").doesNotExist())
                .andReturn();

        String body = login.getResponse().getContentAsString();
        assertThat(body).doesNotContain(ADMIN_PASSWORD).doesNotContain("$2a$").doesNotContain("$2b$");
        MockHttpSession session = (MockHttpSession) login.getRequest().getSession(false);
        assertThat(session).isNotNull();
        assertThat(session.isInvalid()).isFalse();

        mockMvc.perform(get("/api/admin/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value(ADMIN_USERNAME));
    }

    @Test
    void loginWithWrongPasswordReturns401WithoutSession() throws Exception {
        CsrfPair csrf = fetchCsrf(null);
        MvcResult result = mockMvc.perform(withCsrf(post("/api/admin/auth/login"), csrf)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(credentials(ADMIN_USERNAME, "wrong-password")))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value("Invalid username or password."))
                .andReturn();
        assertThat(result.getRequest().getSession(false)).isNull();
    }

    @Test
    void loginWithoutCsrfTokenIsForbidden() throws Exception {
        mockMvc.perform(post("/api/admin/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(credentials(ADMIN_USERNAME, ADMIN_PASSWORD)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.message").value("Invalid or missing CSRF token."));
    }

    @Test
    void loginWithBlankCredentialsIsRejectedByValidation() throws Exception {
        CsrfPair csrf = fetchCsrf(null);
        mockMvc.perform(withCsrf(post("/api/admin/auth/login"), csrf)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(credentials("", "")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.username").exists())
                .andExpect(jsonPath("$.fieldErrors.password").exists());
    }

    @Test
    void meRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/admin/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void logoutInvalidatesSession() throws Exception {
        AdminSession admin = loginAsAdmin();
        MvcResult logout = mockMvc.perform(asAdmin(post("/api/admin/auth/logout"), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Logged out."))
                .andReturn();
        assertThat(logout.getRequest().getSession(false)).isNull();

        mockMvc.perform(get("/api/admin/auth/me").session(new MockHttpSession()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void loginRotatesSessionIdAndInvalidatesPreLoginSession() throws Exception {
        MockHttpSession preLogin = new MockHttpSession();
        String preLoginId = preLogin.getId();
        CsrfPair csrf = fetchCsrf(preLogin);

        MvcResult result = mockMvc.perform(withCsrf(post("/api/admin/auth/login"), csrf)
                        .session(preLogin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(credentials(ADMIN_USERNAME, ADMIN_PASSWORD)))
                .andExpect(status().isOk())
                .andReturn();

        mockMvc.perform(get("/api/admin/auth/me").session(preLogin))
                .andExpect(status().isUnauthorized());
        MockHttpSession authenticated = (MockHttpSession) result.getRequest().getSession(false);
        assertThat(authenticated).isNotNull().isNotSameAs(preLogin);
        assertThat(authenticated.getId()).isNotEqualTo(preLoginId);
        assertThat(authenticated.isInvalid()).isFalse();

        mockMvc.perform(get("/api/admin/auth/me").session(authenticated))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value(ADMIN_USERNAME));
    }

    @Test
    void concurrentAdminSessionsAreIndependentAndLogoutOnlyEndsTheCurrentSession() throws Exception {
        MockHttpSession first = login();
        MockHttpSession second = login();
        assertThat(first.getId()).isNotEqualTo(second.getId());

        mockMvc.perform(get("/api/admin/auth/me").session(first))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/admin/auth/me").session(second))
                .andExpect(status().isOk());

        CsrfPair secondCsrf = fetchCsrf(second);
        MvcResult logout = mockMvc.perform(withCsrf(post("/api/admin/auth/logout"), secondCsrf).session(second))
                .andExpect(status().isOk())
                .andReturn();

        assertThat(second.isInvalid()).isTrue();
        Cookie clearedCsrf = logout.getResponse().getCookie("XSRF-TOKEN");
        assertThat(clearedCsrf).isNotNull();
        assertThat(clearedCsrf.getMaxAge()).isZero();

        // The logged-out session can no longer authenticate, while the other concurrent
        // session for the same administrator remains valid.
        mockMvc.perform(get("/api/admin/auth/me").session(new MockHttpSession()))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/auth/me").session(first))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value(ADMIN_USERNAME));
    }

    // ------------------------------------------------------------------
    // Authorization / CSRF
    // ------------------------------------------------------------------

    @Test
    void everyAdminReadEndpointRequiresAuthentication() throws Exception {
        String[] endpoints = {
                "/api/admin/projects", "/api/admin/skills", "/api/admin/experience",
                "/api/admin/achievements", "/api/admin/messages", "/api/admin/messages/1",
                "/api/admin/dashboard/stats", "/api/admin/profile", "/api/admin/auth/me"
        };
        for (String endpoint : endpoints) {
            mockMvc.perform(get(endpoint))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.status").value(401));
        }
    }

    @Test
    void adminMutationsWithoutSessionAreUnauthorizedEvenWithValidCsrf() throws Exception {
        CsrfPair csrf = fetchCsrf(null);
        mockMvc.perform(withCsrf(post("/api/admin/projects"), csrf)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(newProjectJson("Unauthorized Project", "unauthorized-project")))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(withCsrf(delete("/api/admin/projects/1"), csrf))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(withCsrf(put("/api/admin/skills/1"), csrf)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Hacked\",\"category\":\"TOOLS\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void adminMutationsWithoutCsrfAreForbidden() throws Exception {
        MockHttpSession session = login();
        mockMvc.perform(post("/api/admin/projects")
                        .session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(newProjectJson("No Csrf Project", "no-csrf-project")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Invalid or missing CSRF token."));
        mockMvc.perform(delete("/api/admin/projects/1").session(session))
                .andExpect(status().isForbidden());
    }

    @Test
    void corsAllowsOnlyConfiguredOrigins() throws Exception {
        mockMvc.perform(options("/api/projects")
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"))
                .andExpect(header().string("Access-Control-Allow-Credentials", "true"));

        mockMvc.perform(options("/api/projects")
                        .header("Origin", "https://evil.example")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isForbidden());
    }

    // ------------------------------------------------------------------
    // Project CRUD
    // ------------------------------------------------------------------

    @Test
    void projectCrudFlowWorksEndToEnd() throws Exception {
        AdminSession admin = loginAsAdmin();

        mockMvc.perform(asAdmin(get("/api/admin/projects").param("page", "0").param("size", "10"), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(5)))
                .andExpect(jsonPath("$.totalElements").value(5))
                .andExpect(jsonPath("$.first").value(true));

        MvcResult created = mockMvc.perform(asAdmin(post("/api/admin/projects"), admin)
                        .content(newProjectJson("Test Project", "test-project")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.slug").value("test-project"))
                .andExpect(jsonPath("$.featured").value(true))
                .andExpect(jsonPath("$.technologies", hasSize(3)))
                .andExpect(jsonPath("$.technologies[1]").value("Spring Boot"))
                .andReturn();
        Number createdId = JsonPath.read(created.getResponse().getContentAsString(), "$.id");

        // Duplicate slug is rejected with 409 Conflict.
        mockMvc.perform(asAdmin(post("/api/admin/projects"), admin)
                        .content(newProjectJson("Duplicate Project", "test-project")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value(containsString("test-project")));

        // New project with displayOrder 0 appears before SyllabusAce, but PREEMINENT stays last.
        mockMvc.perform(get("/api/projects"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].slug").value("test-project"))
                .andExpect(jsonPath("$[1].slug").value("syllabusace"))
                .andExpect(jsonPath("$[5].slug").value("preeminent"));

        mockMvc.perform(get("/api/projects/test-project"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Test Project"));

        String updateJson = """
                {
                  "name": "Test Project Updated",
                  "slug": "test-project",
                  "shortDescription": "Updated short description.",
                  "fullDescription": "Updated full description.",
                  "problemStatement": "Updated problem.",
                  "personalContribution": "Updated contribution.",
                  "technologies": ["Java", "MySQL"],
                  "githubUrl": "https://github.com/PURAV1415/test-project",
                  "demoUrl": null,
                  "imageUrl": null,
                  "featured": false,
                  "displayOrder": 4,
                  "active": true
                }
                """;
        mockMvc.perform(asAdmin(put("/api/admin/projects/" + createdId.longValue()), admin)
                        .content(updateJson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Test Project Updated"))
                .andExpect(jsonPath("$.featured").value(false))
                .andExpect(jsonPath("$.displayOrder").value(4))
                .andExpect(jsonPath("$.demoUrl").doesNotExist());

        mockMvc.perform(get("/api/projects/test-project"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Test Project Updated"));

        // Deactivating hides the project from public endpoints but keeps it in admin.
        String deactivateJson = updateJson.replace("\"active\": true", "\"active\": false");
        mockMvc.perform(asAdmin(put("/api/admin/projects/" + createdId.longValue()), admin)
                        .content(deactivateJson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));
        mockMvc.perform(get("/api/projects/test-project"))
                .andExpect(status().isNotFound());

        mockMvc.perform(asAdmin(delete("/api/admin/projects/" + createdId.longValue()), admin))
                .andExpect(status().isNoContent());
        mockMvc.perform(asAdmin(get("/api/admin/projects/" + createdId.longValue()), admin))
                .andExpect(status().isNotFound());
        mockMvc.perform(asAdmin(delete("/api/admin/projects/" + createdId.longValue()), admin))
                .andExpect(status().isNotFound());
    }

    @Test
    void projectValidationRejectsInvalidFields() throws Exception {
        AdminSession admin = loginAsAdmin();
        String invalid = """
                {
                  "name": "",
                  "slug": "Invalid Slug!",
                  "shortDescription": "",
                  "fullDescription": "",
                  "githubUrl": "javascript:alert(1)",
                  "demoUrl": "not-a-url",
                  "technologies": [""]
                }
                """;
        mockMvc.perform(asAdmin(post("/api/admin/projects"), admin).content(invalid))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors.name").exists())
                .andExpect(jsonPath("$.fieldErrors.slug").exists())
                .andExpect(jsonPath("$.fieldErrors.shortDescription").exists())
                .andExpect(jsonPath("$.fieldErrors.fullDescription").exists())
                .andExpect(jsonPath("$.fieldErrors.githubUrl").exists())
                .andExpect(jsonPath("$.fieldErrors.demoUrl").exists())
                .andExpect(jsonPath("$.fieldErrors['technologies[0]']").exists());
    }

    // ------------------------------------------------------------------
    // Skill CRUD
    // ------------------------------------------------------------------

    @Test
    void skillCrudFlowWorksEndToEnd() throws Exception {
        AdminSession admin = loginAsAdmin();

        mockMvc.perform(asAdmin(get("/api/admin/skills"), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(12)));

        MvcResult created = mockMvc.perform(asAdmin(post("/api/admin/skills"), admin)
                        .content("{\"name\":\"Docker\",\"category\":\"TOOLS\",\"icon\":\"docker\",\"displayOrder\":13,\"active\":true}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Docker"))
                .andExpect(jsonPath("$.categoryLabel").value("Tools & Platforms"))
                .andReturn();
        Number id = JsonPath.read(created.getResponse().getContentAsString(), "$.id");

        mockMvc.perform(asAdmin(post("/api/admin/skills"), admin)
                        .content("{\"name\":\"docker\",\"category\":\"TOOLS\"}"))
                .andExpect(status().isConflict());

        mockMvc.perform(get("/api/skills"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(13)))
                .andExpect(jsonPath("$[12].name").value("Docker"));

        mockMvc.perform(asAdmin(put("/api/admin/skills/" + id.longValue()), admin)
                        .content("{\"name\":\"Docker Compose\",\"category\":\"TOOLS\",\"icon\":\"docker\",\"displayOrder\":1,\"active\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Docker Compose"))
                .andExpect(jsonPath("$.active").value(false))
                .andExpect(jsonPath("$.displayOrder").value(1));

        // Inactive skills disappear from the public list.
        mockMvc.perform(get("/api/skills"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(12)));

        mockMvc.perform(asAdmin(delete("/api/admin/skills/" + id.longValue()), admin))
                .andExpect(status().isNoContent());
        mockMvc.perform(asAdmin(get("/api/admin/skills"), admin))
                .andExpect(jsonPath("$", hasSize(12)));
    }

    @Test
    void skillValidationRejectsUnknownCategoryAndBlankName() throws Exception {
        AdminSession admin = loginAsAdmin();
        mockMvc.perform(asAdmin(post("/api/admin/skills"), admin)
                        .content("{\"name\":\"\",\"category\":\"UNKNOWN\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.name").exists())
                .andExpect(jsonPath("$.fieldErrors.category").exists());
    }

    // ------------------------------------------------------------------
    // Experience & Achievement CRUD
    // ------------------------------------------------------------------

    @Test
    void experienceCrudFlowWorksEndToEnd() throws Exception {
        AdminSession admin = loginAsAdmin();
        MvcResult created = mockMvc.perform(asAdmin(post("/api/admin/experience"), admin)
                        .content("{\"title\":\"Test Role\",\"organization\":\"Test Org\",\"description\":\"Did things.\",\"startDate\":\"2024\",\"endDate\":\"2025\",\"type\":\"LEADERSHIP\",\"displayOrder\":9}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Test Role"))
                .andReturn();
        Number id = JsonPath.read(created.getResponse().getContentAsString(), "$.id");

        mockMvc.perform(get("/api/experience"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(5)));

        mockMvc.perform(asAdmin(put("/api/admin/experience/" + id.longValue()), admin)
                        .content("{\"title\":\"Test Training\",\"organization\":\"HITAM\",\"description\":\"Learned a lot.\",\"type\":\"TRAINING\",\"displayOrder\":1}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Test Training"))
                .andExpect(jsonPath("$.type").value("TRAINING"))
                .andExpect(jsonPath("$.startDate").doesNotExist());

        mockMvc.perform(asAdmin(delete("/api/admin/experience/" + id.longValue()), admin))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/experience"))
                .andExpect(jsonPath("$", hasSize(4)));
    }

    @Test
    void achievementCrudFlowWorksEndToEnd() throws Exception {
        AdminSession admin = loginAsAdmin();
        MvcResult created = mockMvc.perform(asAdmin(post("/api/admin/achievements"), admin)
                        .content("{\"title\":\"Test Award\",\"organization\":\"Test Org\",\"description\":\"Won something.\",\"date\":\"2025\",\"displayOrder\":9}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Test Award"))
                .andReturn();
        Number id = JsonPath.read(created.getResponse().getContentAsString(), "$.id");

        mockMvc.perform(asAdmin(put("/api/admin/achievements/" + id.longValue()), admin)
                        .content("{\"title\":\"Test Award Updated\",\"organization\":\"Test Org\",\"description\":\"Won something big.\",\"date\":\"2026\",\"displayOrder\":0}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Test Award Updated"))
                .andExpect(jsonPath("$.date").value("2026"))
                .andExpect(jsonPath("$.displayOrder").value(0));

        mockMvc.perform(get("/api/achievements"))
                .andExpect(jsonPath("$", hasSize(5)))
                .andExpect(jsonPath("$[0].title").value("Test Award Updated"));

        mockMvc.perform(asAdmin(delete("/api/admin/achievements/" + id.longValue()), admin))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/achievements"))
                .andExpect(jsonPath("$", hasSize(4)));
    }

    // ------------------------------------------------------------------
    // Contact messages
    // ------------------------------------------------------------------

    @Test
    void contactMessagesCanBeListedReadMarkedAndDeleted() throws Exception {
        mockMvc.perform(post("/api/contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Grace Hopper","email":"grace@example.com","subject":"Compiler question","message":"Hello Purav, this is a test message for the admin inbox."}
                                """))
                .andExpect(status().isCreated());
        ContactMessage stored = contactMessageRepository.findAll().stream()
                .filter(message -> "Compiler question".equals(message.getSubject()))
                .findFirst().orElseThrow();
        Long messageId = stored.getId();

        AdminSession admin = loginAsAdmin();

        mockMvc.perform(asAdmin(get("/api/admin/messages").param("filter", "unread").param("page", "0").param("size", "5"), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.content[0].subject").value("Compiler question"))
                .andExpect(jsonPath("$.content[0].read").value(false));

        mockMvc.perform(asAdmin(get("/api/admin/messages/" + messageId), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value(containsString("test message for the admin inbox")));

        mockMvc.perform(asAdmin(patch("/api/admin/messages/" + messageId + "/read"), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.read").value(true));

        mockMvc.perform(asAdmin(get("/api/admin/messages").param("filter", "unread").param("size", "50"), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].id", not(org.hamcrest.Matchers.hasItem(messageId.intValue()))));

        mockMvc.perform(asAdmin(get("/api/admin/messages").param("filter", "bogus"), admin))
                .andExpect(status().isBadRequest());

        mockMvc.perform(asAdmin(get("/api/admin/dashboard/stats"), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalProjects").value(5))
                .andExpect(jsonPath("$.totalSkills").value(12))
                .andExpect(jsonPath("$.totalAchievements").value(4))
                .andExpect(jsonPath("$.unreadMessages").value(0))
                .andExpect(jsonPath("$.totalMessages").value(1));

        mockMvc.perform(asAdmin(delete("/api/admin/messages/" + messageId), admin))
                .andExpect(status().isNoContent());
        mockMvc.perform(asAdmin(get("/api/admin/messages/" + messageId), admin))
                .andExpect(status().isNotFound());
    }

    // ------------------------------------------------------------------
    // Profile management
    // ------------------------------------------------------------------

    @Test
    void profileCanBeUpdatedByAdminAndIsValidated() throws Exception {
        AdminSession admin = loginAsAdmin();
        MvcResult current = mockMvc.perform(asAdmin(get("/api/admin/profile"), admin))
                .andExpect(status().isOk())
                .andReturn();
        String profileJson = current.getResponse().getContentAsString();

        String validUpdate = profileJson
                .replace("Developer. Explorer. Problem Solver.", "Developer. Explorer. Problem Solver. Updated");
        mockMvc.perform(asAdmin(put("/api/admin/profile"), admin).content(validUpdate))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.headline").value("Developer. Explorer. Problem Solver. Updated"));

        mockMvc.perform(get("/api/profile"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.headline").value("Developer. Explorer. Problem Solver. Updated"));

        String invalidUpdate = profileJson
                .replace("https://github.com/PURAV1415", "javascript:alert(1)")
                .replace("puravasher1415@gmail.com", "not-an-email");
        mockMvc.perform(asAdmin(put("/api/admin/profile"), admin).content(invalidUpdate))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.githubUrl").exists())
                .andExpect(jsonPath("$.fieldErrors.email").exists());
    }
}
