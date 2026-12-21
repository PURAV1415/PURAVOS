package com.purav.portfolio.controller;

import com.purav.portfolio.entity.ContactMessage;
import com.purav.portfolio.repository.ContactMessageRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.cache.CacheManager;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class PublicApiIntegrationTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ContactMessageRepository contactMessageRepository;
    @Autowired
    private CacheManager cacheManager;

    @BeforeEach
    void clearCaches() {
        cacheManager.getCacheNames().forEach(name -> {
            var cache = cacheManager.getCache(name);
            if (cache != null) {
                cache.clear();
            }
        });
    }

    @Test
    void getProfileReturnsVerifiedPublicProfile() throws Exception {
        mockMvc.perform(get("/api/profile"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.name").value("Purav M Asher"))
                .andExpect(jsonPath("$.headline").value("Developer. Explorer. Problem Solver."))
                .andExpect(jsonPath("$.identity").value(
                        "Computer Science Engineering Student | Developer | Explorer | Problem Solver"))
                .andExpect(jsonPath("$.tagline").value(
                        "Passionate to learn new things and a constant explorer of new destinations."))
                .andExpect(jsonPath("$.philosophy").value(
                        "I believe that almost every repetitive, time-consuming manual task has an opportunity to be simplified through technology."))
                .andExpect(jsonPath("$.email").value("puravasher1415@gmail.com"));
    }

    @Test
    void getSkillsReturnsActiveSkillsInDisplayOrder() throws Exception {
        mockMvc.perform(get("/api/skills"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(12)))
                .andExpect(jsonPath("$[0].name").value("C"))
                .andExpect(jsonPath("$[0].category").value("PROGRAMMING"))
                .andExpect(jsonPath("$[0].categoryLabel").value("Programming"))
                .andExpect(jsonPath("$[6].name").value("Spring Boot"))
                .andExpect(jsonPath("$[11].name").value("Supabase"));
    }

    @Test
    void getProjectsReturnsOrderedProjectsWithPreeminentLast() throws Exception {
        mockMvc.perform(get("/api/projects"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(5)))
                .andExpect(jsonPath("$[0].name").value("SyllabusAce"))
                .andExpect(jsonPath("$[0].slug").value("syllabusace"))
                .andExpect(jsonPath("$[0].featured").value(true))
                .andExpect(jsonPath("$[0].technologies", hasSize(6)))
                .andExpect(jsonPath("$[0].technologies[0]").value("Next.js"))
                .andExpect(jsonPath("$[0].githubUrl").value("https://github.com/PURAV1415/SyallabusAce"))
                .andExpect(jsonPath("$[0].demoUrl").value("https://syallabyus-ace.vercel.app/"))
                .andExpect(jsonPath("$[0].imageUrl").doesNotExist())
                .andExpect(jsonPath("$[1].technologies", hasSize(5)))
                .andExpect(jsonPath("$[1].githubUrl").doesNotExist())
                .andExpect(jsonPath("$[1].demoUrl").doesNotExist())
                .andExpect(jsonPath("$[3].personalContribution").value(containsString("Collaborated with a team")))
                .andExpect(jsonPath("$[4].name").value("PREEMINENT"))
                .andExpect(jsonPath("$[4].featured").value(false))
                .andExpect(jsonPath("$[4].technologies", hasSize(6)))
                .andExpect(jsonPath("$[4].technologies[5]").value("PostgreSQL"));
    }

    @Test
    void getProjectBySlugReturnsProjectOr404() throws Exception {
        mockMvc.perform(get("/api/projects/argumentor-ai"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("ArguMentor AI"));

        mockMvc.perform(get("/api/projects/does-not-exist"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error").value("Not Found"))
                .andExpect(jsonPath("$.message").value(containsString("does-not-exist")))
                .andExpect(jsonPath("$.path").value("/api/projects/does-not-exist"))
                .andExpect(jsonPath("$.timestamp", notNullValue()));
    }

    @Test
    void getExperienceAndAchievementsReturnSeededContent() throws Exception {
        mockMvc.perform(get("/api/experience"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(4)))
                .andExpect(jsonPath("$[0].title").value("NSS Vice President"))
                .andExpect(jsonPath("$[0].type").value("LEADERSHIP"))
                .andExpect(jsonPath("$[3].type").value("TRAINING"))
                .andExpect(jsonPath("$[3].description").value(containsString("semesters 2-1 and 2-2")))
                .andExpect(jsonPath("$[3].startDate").doesNotExist());

        mockMvc.perform(get("/api/achievements"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(4)))
                .andExpect(jsonPath("$[0].title").value("3rd Prize – Frost AI"))
                .andExpect(jsonPath("$[0].organization").value("GDG HITAM"))
                .andExpect(jsonPath("$[0].description").value(containsString("technical development")))
                .andExpect(jsonPath("$[0].date").doesNotExist())
                .andExpect(jsonPath("$[1].title").value("Top 12 – HYP 7.0"))
                .andExpect(jsonPath("$[2].organization").value("HITAM"))
                .andExpect(jsonPath("$[2].description").value(containsString("internal selection process")));
    }

    @Test
    void postContactPersistsValidMessageAsUnread() throws Exception {
        String body = """
                {
                  "name": "  Ada Lovelace  ",
                  "email": "ada@example.com",
                  "subject": "Collaboration idea",
                  "message": "Hello Purav, I would love to collaborate on a project with you."
                }
                """;
        mockMvc.perform(post("/api/contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.message").value("Thanks! Your message has been sent."));

        List<ContactMessage> all = contactMessageRepository.findAll();
        assertThat(all).hasSize(1);
        ContactMessage saved = all.get(0);
        assertThat(saved.getName()).isEqualTo("Ada Lovelace");
        assertThat(saved.getEmail()).isEqualTo("ada@example.com");
        assertThat(saved.getSubject()).isEqualTo("Collaboration idea");
        assertThat(saved.isRead()).isFalse();
        assertThat(saved.getCreatedAt()).isNotNull();
    }

    @Test
    void postContactRejectsInvalidPayloadWithFieldErrors() throws Exception {
        String body = """
                {"name":"A","email":"not-an-email","subject":"","message":"short"}
                """;
        mockMvc.perform(post("/api/contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("Validation failed for one or more fields."))
                .andExpect(jsonPath("$.fieldErrors.name").exists())
                .andExpect(jsonPath("$.fieldErrors.email").exists())
                .andExpect(jsonPath("$.fieldErrors.subject").exists())
                .andExpect(jsonPath("$.fieldErrors.message").exists());
        assertThat(contactMessageRepository.count()).isZero();
    }

    @Test
    void postContactRejectsMalformedJson() throws Exception {
        mockMvc.perform(post("/api/contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{ not-json "))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("Request body is missing or malformed."));
    }

    @Test
    void csrfEndpointReturnsTokenAndSetsCookie() throws Exception {
        MvcResult result = mockMvc.perform(get("/api/csrf"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token", notNullValue()))
                .andExpect(jsonPath("$.headerName").value("X-XSRF-TOKEN"))
                .andReturn();
        assertThat(result.getResponse().getCookie("XSRF-TOKEN")).isNotNull();
    }

    @Test
    void adminEndpointsAreNotPublic() throws Exception {
        mockMvc.perform(get("/api/admin/projects"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value("Authentication is required to access this resource."));
        mockMvc.perform(get("/api/admin/dashboard/stats"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void openApiDocumentationIsAvailable() throws Exception {
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.info.title").value("PURAV.OS API"))
                .andExpect(jsonPath("$.paths['/api/profile']").exists())
                .andExpect(jsonPath("$.paths['/api/admin/projects']").exists());
    }
}
