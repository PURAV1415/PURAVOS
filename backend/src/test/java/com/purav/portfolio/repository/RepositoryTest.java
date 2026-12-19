package com.purav.portfolio.repository;

import com.purav.portfolio.entity.ContactMessage;
import com.purav.portfolio.entity.Project;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Repository behaviour against the migrated schema (H2 in MySQL mode).
 */
@SpringBootTest
@ActiveProfiles("test")
@Transactional
class RepositoryTest {

    @Autowired
    private ProjectRepository projectRepository;
    @Autowired
    private SkillRepository skillRepository;
    @Autowired
    private ContactMessageRepository contactMessageRepository;
    @Autowired
    private AdminRepository adminRepository;
    @Autowired
    private ProfileRepository profileRepository;
    @Autowired
    private EntityManager entityManager;

    private Project newProject(String slug, List<String> technologies) {
        Project project = new Project();
        project.setName("Repo Test Project");
        project.setSlug(slug);
        project.setShortDescription("Short description");
        project.setFullDescription("Full description");
        project.setTechnologies(technologies);
        project.setDisplayOrder(99);
        return project;
    }

    @Test
    void projectTechnologiesAreStoredInOrderAndRemovedWithTheProject() {
        Project saved = projectRepository.saveAndFlush(newProject("repo-tech-test", List.of("Java", "Spring Boot", "MySQL")));
        Long projectId = saved.getId();
        entityManager.flush();
        entityManager.clear();

        Project loaded = projectRepository.findBySlug("repo-tech-test").orElseThrow();
        assertThat(loaded.getTechnologies()).containsExactly("Java", "Spring Boot", "MySQL");

        projectRepository.delete(loaded);
        entityManager.flush();
        entityManager.clear();

        Object remaining = entityManager
                .createNativeQuery("select count(*) from project_technologies where project_id = :id")
                .setParameter("id", projectId)
                .getSingleResult();
        assertThat(((Number) remaining).longValue()).isZero();
    }

    @Test
    void projectLookupsFilterByActiveFlag() {
        Project inactive = newProject("repo-inactive-test", List.of());
        inactive.setActive(false);
        projectRepository.saveAndFlush(inactive);
        entityManager.flush();
        entityManager.clear();

        assertThat(projectRepository.findBySlug("repo-inactive-test")).isPresent();
        assertThat(projectRepository.findBySlugAndActiveTrue("repo-inactive-test")).isEmpty();
        assertThat(projectRepository.findByActiveTrueOrderByDisplayOrderAscIdAsc())
                .extracting(Project::getSlug)
                .doesNotContain("repo-inactive-test")
                .contains("syllabusace", "preeminent");
        assertThat(projectRepository.findBySlug("repo-tech-missing")).isEmpty();
    }

    @Test
    void skillsAreQueriedInDisplayOrderWithCaseInsensitiveLookup() {
        var active = skillRepository.findByActiveTrueOrderByDisplayOrderAscIdAsc();
        assertThat(active).hasSize(12);
        assertThat(active.get(0).getName()).isEqualTo("C");
        assertThat(active.get(11).getName()).isEqualTo("Supabase");
        assertThat(active).extracting(skill -> skill.getDisplayOrder()).isSorted();

        assertThat(skillRepository.existsByNameIgnoreCase("java")).isTrue();
        assertThat(skillRepository.existsByNameIgnoreCase("cobol")).isFalse();
        assertThat(skillRepository.findByNameIgnoreCase("SQL")).isPresent();
        assertThat(skillRepository.findMaxDisplayOrder()).isEqualTo(12);
    }

    @Test
    void contactMessagesArePagedNewestFirst() {
        ContactMessage older = new ContactMessage("Older", "older@example.com", "Older subject", "Older message body.");
        ContactMessage middle = new ContactMessage("Middle", "middle@example.com", "Middle subject", "Middle message body.");
        ContactMessage newest = new ContactMessage("Newest", "newest@example.com", "Newest subject", "Newest message body.");
        ReflectionTestUtils.setField(older, "createdAt", Instant.parse("2026-01-01T10:00:00Z"));
        ReflectionTestUtils.setField(middle, "createdAt", Instant.parse("2026-01-02T10:00:00Z"));
        ReflectionTestUtils.setField(newest, "createdAt", Instant.parse("2026-01-03T10:00:00Z"));
        contactMessageRepository.saveAllAndFlush(List.of(older, newest, middle));
        entityManager.clear();

        Page<ContactMessage> firstPage = contactMessageRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(0, 2));
        assertThat(firstPage.getTotalElements()).isEqualTo(3);
        assertThat(firstPage.getTotalPages()).isEqualTo(2);
        assertThat(firstPage.getContent()).extracting(ContactMessage::getSubject)
                .containsExactly("Newest subject", "Middle subject");

        Page<ContactMessage> unread = contactMessageRepository.findByReadFalseOrderByCreatedAtDesc(PageRequest.of(0, 10));
        assertThat(unread.getTotalElements()).isEqualTo(3);
        assertThat(contactMessageRepository.countByReadFalse()).isEqualTo(3);

        ContactMessage toMark = firstPage.getContent().get(0);
        toMark.setRead(true);
        contactMessageRepository.saveAndFlush(toMark);
        entityManager.clear();
        assertThat(contactMessageRepository.countByReadFalse()).isEqualTo(2);
        assertThat(contactMessageRepository.findByReadTrueOrderByCreatedAtDesc(PageRequest.of(0, 10)).getTotalElements())
                .isEqualTo(1);
    }

    @Test
    void adminAndProfileRepositoriesFindSeededRecords() {
        var admin = adminRepository.findByUsername("testadmin");
        assertThat(admin).isPresent();
        assertThat(adminRepository.existsByUsername("nobody")).isFalse();
        assertThat(profileRepository.findFirstByOrderByIdAsc()).isPresent();
        assertThat(profileRepository.count()).isEqualTo(1);
    }
}
