package com.purav.portfolio.repository;

import com.purav.portfolio.entity.Achievement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface AchievementRepository extends JpaRepository<Achievement, Long> {

    List<Achievement> findAllByOrderByDisplayOrderAscIdAsc();

    @Query("select coalesce(max(a.displayOrder), 0) from Achievement a")
    int findMaxDisplayOrder();
}
