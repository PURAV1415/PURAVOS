package com.purav.portfolio.service;

import com.purav.portfolio.dto.DashboardStatsDto;
import com.purav.portfolio.repository.AchievementRepository;
import com.purav.portfolio.repository.ContactMessageRepository;
import com.purav.portfolio.repository.ExperienceRepository;
import com.purav.portfolio.repository.ProjectRepository;
import com.purav.portfolio.repository.SkillRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DashboardService {

    private final ProjectRepository projectRepository;
    private final SkillRepository skillRepository;
    private final ExperienceRepository experienceRepository;
    private final AchievementRepository achievementRepository;
    private final ContactMessageRepository contactMessageRepository;

    public DashboardService(ProjectRepository projectRepository,
                            SkillRepository skillRepository,
                            ExperienceRepository experienceRepository,
                            AchievementRepository achievementRepository,
                            ContactMessageRepository contactMessageRepository) {
        this.projectRepository = projectRepository;
        this.skillRepository = skillRepository;
        this.experienceRepository = experienceRepository;
        this.achievementRepository = achievementRepository;
        this.contactMessageRepository = contactMessageRepository;
    }

    @Transactional(readOnly = true)
    public DashboardStatsDto getStats() {
        return new DashboardStatsDto(
                projectRepository.count(),
                projectRepository.countByActiveTrue(),
                skillRepository.count(),
                experienceRepository.count(),
                achievementRepository.count(),
                contactMessageRepository.count(),
                contactMessageRepository.countByReadFalse()
        );
    }
}
