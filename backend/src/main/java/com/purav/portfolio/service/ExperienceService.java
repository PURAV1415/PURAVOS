package com.purav.portfolio.service;

import com.purav.portfolio.dto.ExperienceDto;
import com.purav.portfolio.dto.ExperienceRequest;
import com.purav.portfolio.entity.Experience;
import com.purav.portfolio.entity.ExperienceType;
import com.purav.portfolio.exception.ResourceNotFoundException;
import com.purav.portfolio.mapper.ExperienceMapper;
import com.purav.portfolio.repository.ExperienceRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ExperienceService {

    private final ExperienceRepository experienceRepository;
    private final ExperienceMapper experienceMapper;

    public ExperienceService(ExperienceRepository experienceRepository, ExperienceMapper experienceMapper) {
        this.experienceRepository = experienceRepository;
        this.experienceMapper = experienceMapper;
    }

    @Cacheable(cacheNames = "experiences", key = "'all'")
    @Transactional(readOnly = true)
    public List<ExperienceDto> getAllExperiences() {
        return experienceRepository.findAllByOrderByDisplayOrderAscIdAsc().stream()
                .map(experienceMapper::toDto)
                .toList();
    }

    @CacheEvict(cacheNames = "experiences", allEntries = true)
    @Transactional
    public ExperienceDto createExperience(ExperienceRequest request) {
        int order = request.displayOrder() != null
                ? request.displayOrder()
                : experienceRepository.findMaxDisplayOrder() + 1;
        Experience experience = new Experience(
                request.title().trim(),
                trimToNull(request.organization()),
                trimToNull(request.description()),
                trimToNull(request.startDate()),
                trimToNull(request.endDate()),
                request.type() == null ? ExperienceType.LEADERSHIP : request.type(),
                order
        );
        return experienceMapper.toDto(experienceRepository.save(experience));
    }

    @CacheEvict(cacheNames = "experiences", allEntries = true)
    @Transactional
    public ExperienceDto updateExperience(Long id, ExperienceRequest request) {
        Experience experience = experienceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Experience", id));
        experience.setTitle(request.title().trim());
        experience.setOrganization(trimToNull(request.organization()));
        experience.setDescription(trimToNull(request.description()));
        experience.setStartDate(trimToNull(request.startDate()));
        experience.setEndDate(trimToNull(request.endDate()));
        if (request.type() != null) {
            experience.setType(request.type());
        }
        if (request.displayOrder() != null) {
            experience.setDisplayOrder(request.displayOrder());
        }
        return experienceMapper.toDto(experienceRepository.saveAndFlush(experience));
    }

    @CacheEvict(cacheNames = "experiences", allEntries = true)
    @Transactional
    public void deleteExperience(Long id) {
        Experience experience = experienceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Experience", id));
        experienceRepository.delete(experience);
    }

    private String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
