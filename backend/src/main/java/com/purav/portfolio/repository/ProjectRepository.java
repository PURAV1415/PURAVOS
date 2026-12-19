package com.purav.portfolio.repository;

import com.purav.portfolio.entity.Project;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface ProjectRepository extends JpaRepository<Project, Long> {

    @EntityGraph(attributePaths = "technologies")
    List<Project> findByActiveTrueOrderByDisplayOrderAscIdAsc();

    @EntityGraph(attributePaths = "technologies")
    Optional<Project> findBySlug(String slug);

    @EntityGraph(attributePaths = "technologies")
    Optional<Project> findBySlugAndActiveTrue(String slug);

    Page<Project> findAllByOrderByDisplayOrderAscIdAsc(Pageable pageable);

    List<Project> findAllByOrderByDisplayOrderAscIdAsc();

    long countByActiveTrue();

    boolean existsBySlug(String slug);

    boolean existsBySlugAndIdNot(String slug, Long id);

    @Query("select coalesce(max(p.displayOrder), 0) from Project p")
    int findMaxDisplayOrder();
}
