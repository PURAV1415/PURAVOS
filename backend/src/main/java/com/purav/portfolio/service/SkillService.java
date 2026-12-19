package com.purav.portfolio.service;

import com.purav.portfolio.dto.SkillDto;
import com.purav.portfolio.dto.SkillRequest;
import com.purav.portfolio.entity.Skill;
import com.purav.portfolio.exception.DuplicateResourceException;
import com.purav.portfolio.exception.ResourceNotFoundException;
import com.purav.portfolio.mapper.SkillMapper;
import com.purav.portfolio.repository.SkillRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class SkillService {

    private final SkillRepository skillRepository;
    private final SkillMapper skillMapper;

    public SkillService(SkillRepository skillRepository, SkillMapper skillMapper) {
        this.skillRepository = skillRepository;
        this.skillMapper = skillMapper;
    }

    @Cacheable(cacheNames = "skills", key = "'active'")
    @Transactional(readOnly = true)
    public List<SkillDto> getActiveSkills() {
        return skillRepository.findByActiveTrueOrderByDisplayOrderAscIdAsc().stream()
                .map(skillMapper::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<SkillDto> getAllSkills() {
        return skillRepository.findAllByOrderByDisplayOrderAscIdAsc().stream()
                .map(skillMapper::toDto)
                .toList();
    }

    @CacheEvict(cacheNames = "skills", allEntries = true)
    @Transactional
    public SkillDto createSkill(SkillRequest request) {
        String name = request.name().trim();
        if (skillRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("A skill named '" + name + "' already exists.");
        }
        int order = request.displayOrder() != null ? request.displayOrder() : skillRepository.findMaxDisplayOrder() + 1;
        boolean active = request.active() == null || request.active();
        Skill skill = new Skill(name, request.category(), order, trimToNull(request.icon()), active);
        return skillMapper.toDto(skillRepository.save(skill));
    }

    @CacheEvict(cacheNames = "skills", allEntries = true)
    @Transactional
    public SkillDto updateSkill(Long id, SkillRequest request) {
        Skill skill = skillRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Skill", id));
        String name = request.name().trim();
        if (skillRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new DuplicateResourceException("A skill named '" + name + "' already exists.");
        }
        skill.setName(name);
        skill.setCategory(request.category());
        skill.setIcon(trimToNull(request.icon()));
        if (request.displayOrder() != null) {
            skill.setDisplayOrder(request.displayOrder());
        }
        if (request.active() != null) {
            skill.setActive(request.active());
        }
        return skillMapper.toDto(skillRepository.saveAndFlush(skill));
    }

    @CacheEvict(cacheNames = "skills", allEntries = true)
    @Transactional
    public void deleteSkill(Long id) {
        Skill skill = skillRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Skill", id));
        skillRepository.delete(skill);
    }

    private String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
