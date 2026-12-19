package com.purav.portfolio.service;

import com.purav.portfolio.dto.PageResponse;
import com.purav.portfolio.dto.ProjectDto;
import com.purav.portfolio.dto.ProjectRequest;
import com.purav.portfolio.entity.Project;
import com.purav.portfolio.exception.DuplicateResourceException;
import com.purav.portfolio.exception.ResourceNotFoundException;
import com.purav.portfolio.mapper.ProjectMapper;
import com.purav.portfolio.repository.ProjectRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.cache.annotation.Caching;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;

@Service
public class ProjectService {

    /** PREEMINENT is pinned as the final project on the public portfolio, regardless of sort edits. */
    public static final String PINNED_LAST_SLUG = "preeminent";

    private final ProjectRepository projectRepository;
    private final ProjectMapper projectMapper;

    public ProjectService(ProjectRepository projectRepository, ProjectMapper projectMapper) {
        this.projectRepository = projectRepository;
        this.projectMapper = projectMapper;
    }

    @Cacheable(cacheNames = "projects", key = "'public'")
    @Transactional(readOnly = true)
    public List<ProjectDto> getPublicProjects() {
        List<ProjectDto> projects = new ArrayList<>(projectRepository
                .findByActiveTrueOrderByDisplayOrderAscIdAsc().stream()
                .map(projectMapper::toDto)
                .toList());
        // Stable sort: everything keeps its configured order, PREEMINENT is always moved to the end.
        projects.sort((a, b) -> Boolean.compare(PINNED_LAST_SLUG.equals(a.slug()), PINNED_LAST_SLUG.equals(b.slug())));
        return List.copyOf(projects);
    }

    @Cacheable(cacheNames = "project", key = "#slug")
    @Transactional(readOnly = true)
    public ProjectDto getPublicProjectBySlug(String slug) {
        return projectRepository.findBySlugAndActiveTrue(slug)
                .map(projectMapper::toDto)
                .orElseThrow(() -> new ResourceNotFoundException("Project", slug));
    }

    @Transactional(readOnly = true)
    public PageResponse<ProjectDto> getAdminProjects(int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        Page<Project> result = projectRepository.findAllByOrderByDisplayOrderAscIdAsc(PageRequest.of(safePage, safeSize));
        // Map inside the transaction so the lazy technologies collection can be initialized safely.
        List<ProjectDto> content = result.getContent().stream().map(projectMapper::toDto).toList();
        return new PageResponse<>(content, result.getNumber(), result.getSize(), result.getTotalElements(),
                result.getTotalPages(), result.isFirst(), result.isLast());
    }

    @Transactional(readOnly = true)
    public ProjectDto getAdminProject(Long id) {
        return projectMapper.toDto(findProject(id));
    }

    @Caching(evict = {
            @CacheEvict(cacheNames = "projects", allEntries = true),
            @CacheEvict(cacheNames = "project", allEntries = true)
    })
    @Transactional
    public ProjectDto createProject(ProjectRequest request) {
        String slug = request.slug().trim();
        if (projectRepository.existsBySlug(slug)) {
            throw new DuplicateResourceException("A project with slug '" + slug + "' already exists.");
        }
        Project project = new Project();
        project.setSlug(slug);
        applyRequest(project, request, true);
        return projectMapper.toDto(projectRepository.saveAndFlush(project));
    }

    @Caching(evict = {
            @CacheEvict(cacheNames = "projects", allEntries = true),
            @CacheEvict(cacheNames = "project", allEntries = true)
    })
    @Transactional
    public ProjectDto updateProject(Long id, ProjectRequest request) {
        Project project = findProject(id);
        String slug = request.slug().trim();
        if (projectRepository.existsBySlugAndIdNot(slug, id)) {
            throw new DuplicateResourceException("A project with slug '" + slug + "' already exists.");
        }
        project.setSlug(slug);
        applyRequest(project, request, false);
        return projectMapper.toDto(projectRepository.saveAndFlush(project));
    }

    @Caching(evict = {
            @CacheEvict(cacheNames = "projects", allEntries = true),
            @CacheEvict(cacheNames = "project", allEntries = true)
    })
    @Transactional
    public void deleteProject(Long id) {
        Project project = findProject(id);
        projectRepository.delete(project);
    }

    private Project findProject(Long id) {
        return projectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project", id));
    }

    private void applyRequest(Project project, ProjectRequest request, boolean creating) {
        project.setName(request.name().trim());
        project.setShortDescription(request.shortDescription().trim());
        project.setFullDescription(request.fullDescription().trim());
        project.setProblemStatement(trimToNull(request.problemStatement()));
        project.setPersonalContribution(trimToNull(request.personalContribution()));
        project.setTechnologies(normalizeTechnologies(request.technologies()));
        project.setGithubUrl(trimToNull(request.githubUrl()));
        project.setDemoUrl(trimToNull(request.demoUrl()));
        project.setImageUrl(trimToNull(request.imageUrl()));

        if (request.featured() != null) {
            project.setFeatured(request.featured());
        } else if (creating) {
            project.setFeatured(false);
        }
        if (request.active() != null) {
            project.setActive(request.active());
        } else if (creating) {
            project.setActive(true);
        }
        if (request.displayOrder() != null) {
            project.setDisplayOrder(request.displayOrder());
        } else if (creating) {
            project.setDisplayOrder(projectRepository.findMaxDisplayOrder() + 1);
        }
    }

    private List<String> normalizeTechnologies(List<String> technologies) {
        if (technologies == null) {
            return List.of();
        }
        Set<String> unique = new LinkedHashSet<>();
        technologies.stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(value -> !value.isEmpty())
                .forEach(unique::add);
        return new ArrayList<>(unique);
    }

    private String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
