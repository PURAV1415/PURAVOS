package com.purav.portfolio.service;

import com.purav.portfolio.dto.ProjectDto;
import com.purav.portfolio.dto.ProjectRequest;
import com.purav.portfolio.entity.Project;
import com.purav.portfolio.exception.DuplicateResourceException;
import com.purav.portfolio.exception.ResourceNotFoundException;
import com.purav.portfolio.mapper.ProjectMapper;
import com.purav.portfolio.repository.ProjectRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProjectServiceTest {

    @Mock
    private ProjectRepository projectRepository;

    private ProjectService projectService;

    @BeforeEach
    void setUp() {
        projectService = new ProjectService(projectRepository, new ProjectMapper());
    }

    private Project project(long id, String name, String slug, int order, boolean featured, boolean active) {
        Project project = new Project();
        ReflectionTestUtils.setField(project, "id", id);
        project.setName(name);
        project.setSlug(slug);
        project.setShortDescription(name + " short");
        project.setFullDescription(name + " full");
        project.setDisplayOrder(order);
        project.setFeatured(featured);
        project.setActive(active);
        return project;
    }

    private ProjectRequest request(String name, String slug, Boolean featured, Integer displayOrder,
                                   Boolean active, List<String> technologies) {
        return new ProjectRequest(name, slug, "Short description", "Full description", "Problem",
                "Contribution", technologies, " https://github.com/PURAV1415/example ", "", null,
                featured, displayOrder, active);
    }

    @Test
    void getPublicProjectsAlwaysPinsPreeminentLastEvenIfItsOrderIsLower() {
        Project preeminent = project(1, "PREEMINENT", "preeminent", 0, false, true);
        Project syllabusAce = project(2, "SyllabusAce", "syllabusace", 1, true, true);
        Project argus = project(3, "ArguMentor AI", "argumentor-ai", 2, false, true);
        when(projectRepository.findByActiveTrueOrderByDisplayOrderAscIdAsc())
                .thenReturn(List.of(preeminent, syllabusAce, argus));

        List<ProjectDto> result = projectService.getPublicProjects();

        assertThat(result).extracting(ProjectDto::slug)
                .containsExactly("syllabusace", "argumentor-ai", "preeminent");
        assertThat(result.get(0).featured()).isTrue();
    }

    @Test
    void getPublicProjectsPreservesRepositoryOrderForOtherProjects() {
        // The repository returns rows ordered by displayOrder, id; the service only pins PREEMINENT last.
        Project a = project(1, "Alpha", "alpha", 1, false, true);
        Project b = project(2, "Beta", "beta", 2, false, true);
        Project pre = project(3, "PREEMINENT", "preeminent", 0, false, true);
        when(projectRepository.findByActiveTrueOrderByDisplayOrderAscIdAsc()).thenReturn(List.of(a, pre, b));

        List<ProjectDto> result = projectService.getPublicProjects();

        assertThat(result).extracting(ProjectDto::slug).containsExactly("alpha", "beta", "preeminent");
    }

    @Test
    void getPublicProjectBySlugReturnsMappedProject() {
        when(projectRepository.findBySlugAndActiveTrue("syllabusace"))
                .thenReturn(Optional.of(project(1, "SyllabusAce", "syllabusace", 1, true, true)));

        ProjectDto dto = projectService.getPublicProjectBySlug("syllabusace");

        assertThat(dto.name()).isEqualTo("SyllabusAce");
        assertThat(dto.slug()).isEqualTo("syllabusace");
    }

    @Test
    void getPublicProjectBySlugThrowsWhenMissingOrInactive() {
        when(projectRepository.findBySlugAndActiveTrue("missing")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> projectService.getPublicProjectBySlug("missing"))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("missing");
    }

    @Test
    void createProjectRejectsDuplicateSlug() {
        when(projectRepository.existsBySlug("syllabusace")).thenReturn(true);

        assertThatThrownBy(() -> projectService.createProject(
                request("SyllabusAce Clone", "syllabusace", null, null, null, List.of())))
                .isInstanceOf(DuplicateResourceException.class)
                .hasMessageContaining("syllabusace");
        verify(projectRepository, never()).saveAndFlush(any());
    }

    @Test
    void createProjectAppliesDefaultsNormalizesTechnologiesAndTrimsFields() {
        when(projectRepository.existsBySlug("new-project")).thenReturn(false);
        when(projectRepository.findMaxDisplayOrder()).thenReturn(7);
        when(projectRepository.saveAndFlush(any(Project.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ProjectDto dto = projectService.createProject(request("  New Project  ", "new-project", null, null, null,
                List.of(" Java ", "Java", "MySQL", "")));

        assertThat(dto.name()).isEqualTo("New Project");
        assertThat(dto.slug()).isEqualTo("new-project");
        assertThat(dto.featured()).isFalse();
        assertThat(dto.active()).isTrue();
        assertThat(dto.displayOrder()).isEqualTo(8);
        assertThat(dto.technologies()).containsExactly("Java", "MySQL");
        assertThat(dto.githubUrl()).isEqualTo("https://github.com/PURAV1415/example");
        assertThat(dto.demoUrl()).isNull();
        assertThat(dto.imageUrl()).isNull();

        ArgumentCaptor<Project> captor = ArgumentCaptor.forClass(Project.class);
        verify(projectRepository).saveAndFlush(captor.capture());
        assertThat(captor.getValue().getTechnologies()).containsExactly("Java", "MySQL");
    }

    @Test
    void updateProjectThrowsWhenProjectDoesNotExist() {
        when(projectRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> projectService.updateProject(99L,
                request("Ghost", "ghost", null, null, null, List.of())))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("99");
    }

    @Test
    void updateProjectRejectsSlugTakenByAnotherProject() {
        when(projectRepository.findById(5L)).thenReturn(Optional.of(project(5, "PREEMINENT", "preeminent", 5, false, true)));
        when(projectRepository.existsBySlugAndIdNot("syllabusace", 5L)).thenReturn(true);

        assertThatThrownBy(() -> projectService.updateProject(5L,
                request("Hijack", "syllabusace", null, null, null, List.of())))
                .isInstanceOf(DuplicateResourceException.class);
        verify(projectRepository, never()).saveAndFlush(any());
    }

    @Test
    void updateProjectKeepsFlagsAndOrderWhenOmitted() {
        Project existing = project(5, "PREEMINENT", "preeminent", 3, true, false);
        when(projectRepository.findById(5L)).thenReturn(Optional.of(existing));
        when(projectRepository.existsBySlugAndIdNot("preeminent", 5L)).thenReturn(false);
        when(projectRepository.saveAndFlush(any(Project.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ProjectDto dto = projectService.updateProject(5L,
                request("PREEMINENT", "preeminent", null, null, null, List.of()));

        assertThat(dto.featured()).isTrue();
        assertThat(dto.active()).isFalse();
        assertThat(dto.displayOrder()).isEqualTo(3);
        assertThat(dto.technologies()).isEmpty();
    }

    @Test
    void deleteProjectThrowsWhenMissing() {
        when(projectRepository.findById(42L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> projectService.deleteProject(42L))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(projectRepository, never()).delete(any());
    }
}
