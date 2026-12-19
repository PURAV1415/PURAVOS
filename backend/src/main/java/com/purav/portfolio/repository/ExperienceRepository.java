package com.purav.portfolio.repository;

import com.purav.portfolio.entity.Experience;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface ExperienceRepository extends JpaRepository<Experience, Long> {

    List<Experience> findAllByOrderByDisplayOrderAscIdAsc();

    @Query("select coalesce(max(e.displayOrder), 0) from Experience e")
    int findMaxDisplayOrder();
}
