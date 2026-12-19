package com.purav.portfolio.repository;

import com.purav.portfolio.entity.Skill;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface SkillRepository extends JpaRepository<Skill, Long> {

    List<Skill> findByActiveTrueOrderByDisplayOrderAscIdAsc();

    List<Skill> findAllByOrderByDisplayOrderAscIdAsc();

    Optional<Skill> findByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);

    @Query("select coalesce(max(s.displayOrder), 0) from Skill s")
    int findMaxDisplayOrder();
}
