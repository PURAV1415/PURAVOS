package com.purav.portfolio;

import com.purav.portfolio.dto.ProjectDto;
import com.purav.portfolio.dto.ProfileDto;
import com.purav.portfolio.entity.ExperienceType;
import com.purav.portfolio.dto.ExperienceDto;
import com.purav.portfolio.entity.Admin;
import com.purav.portfolio.repository.AchievementRepository;
import com.purav.portfolio.repository.AdminRepository;
import com.purav.portfolio.repository.ExperienceRepository;
import com.purav.portfolio.repository.ProfileRepository;
import com.purav.portfolio.repository.ProjectRepository;
import com.purav.portfolio.repository.SkillRepository;
import com.purav.portfolio.service.AchievementService;
import com.purav.portfolio.service.ExperienceService;
import com.purav.portfolio.service.ProfileService;
import com.purav.portfolio.service.ProjectService;
import com.purav.portfolio.service.SkillService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Verifies that the application context starts, Flyway migrations run and the
 * verified seed content is present and ordered correctly.
 */
@SpringBootTest
@ActiveProfiles("test")
class PortfolioApplicationTests {

    @Autowired
    private ProfileService profileService;
    @Autowired
    private SkillService skillService;
    @Autowired
    private ProjectService projectService;
    @Autowired
    private ExperienceService experienceService;
    @Autowired
    private AchievementService achievementService;
    @Autowired
    private ProfileRepository profileRepository;
    @Autowired
    private SkillRepository skillRepository;
    @Autowired
    private ProjectRepository projectRepository;
    @Autowired
    private ExperienceRepository experienceRepository;
    @Autowired
    private AchievementRepository achievementRepository;
    @Autowired
    private AdminRepository adminRepository;
    @Autowired
    private PasswordEncoder passwordEncoder;

    @Test
    void contextLoadsAndSeedDataIsPresent() {
        ProfileDto profile = profileService.getProfile();
        assertThat(profile.name()).isEqualTo("Purav M Asher");
        assertThat(profile.headline()).isEqualTo("Developer. Explorer. Problem Solver.");
        assertThat(profile.email()).isEqualTo("puravasher1415@gmail.com");
        assertThat(profile.githubUrl()).isEqualTo("https://github.com/PURAV1415");
        assertThat(profile.linkedinUrl()).isEqualTo("https://www.linkedin.com/in/purav-m-asher-8807b9325/");
        assertThat(profile.college()).isEqualTo("Hyderabad Institute of Technology and Management (HITAM)");
        assertThat(profile.location()).isEqualTo("Hyderabad, India");
        assertThat(profile.photoUrl()).isNull();
        assertThat(profile.aboutText()).contains("Contra and GTA Vice City");
        assertThat(profile.aboutText()).contains("simplify everyday tasks");
        assertThat(profile.aboutText()).doesNotContain("Editable placeholder");

        assertThat(profileRepository.count()).isEqualTo(1);
        assertThat(skillRepository.count()).isEqualTo(12);
        assertThat(projectRepository.count()).isEqualTo(5);
        assertThat(experienceRepository.count()).isEqualTo(4);
        assertThat(achievementRepository.count()).isEqualTo(4);
    }

    @Test
    void skillsAreSeededInVerifiedCategories() {
        var skills = skillService.getActiveSkills();
        assertThat(skills).hasSize(12);
        assertThat(skills).extracting(s -> s.name())
                .containsExactly("C", "Python", "Java", "SQL", "HTML", "CSS",
                        "Spring Boot", "REST APIs", "Git", "GitHub", "Firebase", "Supabase");
        assertThat(skills).allMatch(s -> s.active());
    }

    @Test
    void projectsKeepRequiredOrderWithSyllabusAceFeaturedAndPreeminentLast() {
        List<ProjectDto> projects = projectService.getPublicProjects();
        assertThat(projects).extracting(ProjectDto::name).containsExactly(
                "SyllabusAce",
                "Semantic Plagiarism Detection Agent",
                "ArguMentor AI",
                "Event Management System",
                "PREEMINENT");
        assertThat(projects.get(0).featured()).isTrue();
        assertThat(projects.get(0).slug()).isEqualTo("syllabusace");
        assertThat(projects.get(0).shortDescription()).startsWith("An AI-powered study assistant");
        assertThat(projects.get(0).fullDescription()).contains("approximately 10–15 active users");
        assertThat(projects.get(0).fullDescription()).contains("first hackathon-winning project");
        assertThat(projects.get(0).technologies())
                .containsExactly("Next.js", "TypeScript", "Genkit", "Gemini API", "Firebase App Hosting", "Tailwind CSS");
        assertThat(projects.get(0).githubUrl()).isEqualTo("https://github.com/PURAV1415/SyallabusAce");
        assertThat(projects.get(0).demoUrl()).isEqualTo("https://syallabyus-ace.vercel.app/");
        assertThat(projects.get(0).imageUrl()).isNull();
        assertThat(projects.stream().filter(ProjectDto::featured)).hasSize(1);
        assertThat(projects.get(projects.size() - 1).slug()).isEqualTo("preeminent");

        // Owner-supplied content is seeded without leftover editable placeholders.
        assertThat(projects).allSatisfy(project -> {
            assertThat(project.shortDescription()).doesNotContain("Editable placeholder");
            assertThat(project.fullDescription()).doesNotContain("Editable placeholder");
            assertThat(project.problemStatement()).doesNotContain("Editable placeholder");
            assertThat(project.personalContribution()).doesNotContain("Editable placeholder");
            assertThat(project.technologies()).isNotEmpty();
        });

        // Semantic Plagiarism Detection Agent has no public repository or demo link yet.
        ProjectDto semantic = projects.get(1);
        assertThat(semantic.technologies()).containsExactly("Python", "NLP", "Ollama", "Qwen", "Semantic Analysis");
        assertThat(semantic.githubUrl()).isNull();
        assertThat(semantic.demoUrl()).isNull();

        // PREEMINENT is team-contributed and its HYP achievement is 7.0 (not 8.0).
        assertThat(projects.get(4).githubUrl()).isEqualTo("https://github.com/PURAV1415/PREEMINENT");
        assertThat(projects.get(4).demoUrl()).isEqualTo("https://preeminent-drab.vercel.app");
    }

    @Test
    void experienceAndAchievementsAreSeededWithVerifiedTitles() {
        List<ExperienceDto> experiences = experienceService.getAllExperiences();
        assertThat(experiences).hasSize(4);
        assertThat(experiences.get(0).title()).isEqualTo("NSS Vice President");
        assertThat(experiences.get(0).organization()).isEqualTo("National Service Scheme (NSS)");
        assertThat(experiences.get(0).startDate()).isEqualTo("2025");
        assertThat(experiences.get(0).endDate()).isEqualTo("2026");
        assertThat(experiences.get(0).type()).isEqualTo(ExperienceType.LEADERSHIP);
        assertThat(experiences.get(0).description()).contains("volunteer coordination");
        assertThat(experiences.get(1).title()).isEqualTo("SSG Student Coordinator – CSE");
        assertThat(experiences.get(2).title()).isEqualTo("HHC Hackathon Club – Co-lead");
        assertThat(experiences.get(2).organization()).isEqualTo("HITAM Hackathon Club (HHC)");
        assertThat(experiences.get(2).startDate()).isNull();
        assertThat(experiences.get(3).type()).isEqualTo(ExperienceType.TRAINING);
        assertThat(experiences.get(3).organization()).isEqualTo("HITAM");
        assertThat(experiences.get(3).description()).contains("Spring Boot, REST APIs");
        assertThat(experiences).allSatisfy(experience ->
                assertThat(experience.description()).doesNotContain("Editable placeholder"));

        var achievements = achievementService.getAllAchievements();
        assertThat(achievements).extracting(a -> a.title()).containsExactly(
                "3rd Prize – Frost AI",
                "Top 12 – HYP 7.0",
                "SIH Internal Hackathon – 2024",
                "SIH Internal Hackathon – 2025");
        assertThat(achievements.get(0).organization()).isEqualTo("GDG HITAM");
        assertThat(achievements.get(0).date()).isNull();
        assertThat(achievements.get(0).description()).contains("technical development");
        assertThat(achievements.get(1).organization()).isEqualTo("HITAM — HYP 7.0");
        assertThat(achievements.get(1).description()).contains("Top 12 teams out of 50");
        assertThat(achievements.get(2).organization()).isEqualTo("HITAM");
        assertThat(achievements.get(2).description()).contains("internal selection process");
        assertThat(achievements.get(3).organization()).isEqualTo("HITAM");
        assertThat(achievements.get(3).date()).isEqualTo("2025");
        assertThat(achievements).allSatisfy(achievement -> {
            assertThat(achievement.description()).doesNotContain("Editable placeholder");
            assertThat(achievement.description()).doesNotContain("national-level");
        });
    }

    @Test
    void firstAdminIsBootstrappedFromEnvironmentWithBcryptHash() {
        Admin admin = adminRepository.findByUsername("testadmin").orElseThrow();
        assertThat(admin.getRole()).isEqualTo("ADMIN");
        assertThat(admin.isEnabled()).isTrue();
        assertThat(admin.getPasswordHash()).isNotEqualTo("TestAdmin#2026");
        assertThat(admin.getPasswordHash()).startsWith("$2");
        assertThat(passwordEncoder.matches("TestAdmin#2026", admin.getPasswordHash())).isTrue();
    }
}
