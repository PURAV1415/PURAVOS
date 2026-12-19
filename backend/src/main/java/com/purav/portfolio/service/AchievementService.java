package com.purav.portfolio.service;

import com.purav.portfolio.dto.AchievementDto;
import com.purav.portfolio.dto.AchievementRequest;
import com.purav.portfolio.entity.Achievement;
import com.purav.portfolio.exception.ResourceNotFoundException;
import com.purav.portfolio.mapper.AchievementMapper;
import com.purav.portfolio.repository.AchievementRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AchievementService {

    private final AchievementRepository achievementRepository;
    private final AchievementMapper achievementMapper;

    public AchievementService(AchievementRepository achievementRepository, AchievementMapper achievementMapper) {
        this.achievementRepository = achievementRepository;
        this.achievementMapper = achievementMapper;
    }

    @Cacheable(cacheNames = "achievements", key = "'all'")
    @Transactional(readOnly = true)
    public List<AchievementDto> getAllAchievements() {
        return achievementRepository.findAllByOrderByDisplayOrderAscIdAsc().stream()
                .map(achievementMapper::toDto)
                .toList();
    }

    @CacheEvict(cacheNames = "achievements", allEntries = true)
    @Transactional
    public AchievementDto createAchievement(AchievementRequest request) {
        int order = request.displayOrder() != null
                ? request.displayOrder()
                : achievementRepository.findMaxDisplayOrder() + 1;
        Achievement achievement = new Achievement(
                request.title().trim(),
                trimToNull(request.organization()),
                trimToNull(request.description()),
                trimToNull(request.date()),
                order
        );
        return achievementMapper.toDto(achievementRepository.save(achievement));
    }

    @CacheEvict(cacheNames = "achievements", allEntries = true)
    @Transactional
    public AchievementDto updateAchievement(Long id, AchievementRequest request) {
        Achievement achievement = achievementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Achievement", id));
        achievement.setTitle(request.title().trim());
        achievement.setOrganization(trimToNull(request.organization()));
        achievement.setDescription(trimToNull(request.description()));
        achievement.setDate(trimToNull(request.date()));
        if (request.displayOrder() != null) {
            achievement.setDisplayOrder(request.displayOrder());
        }
        return achievementMapper.toDto(achievementRepository.saveAndFlush(achievement));
    }

    @CacheEvict(cacheNames = "achievements", allEntries = true)
    @Transactional
    public void deleteAchievement(Long id) {
        Achievement achievement = achievementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Achievement", id));
        achievementRepository.delete(achievement);
    }

    private String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
