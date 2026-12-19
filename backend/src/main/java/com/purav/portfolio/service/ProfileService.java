package com.purav.portfolio.service;

import com.purav.portfolio.dto.ProfileDto;
import com.purav.portfolio.dto.ProfileUpdateRequest;
import com.purav.portfolio.entity.Profile;
import com.purav.portfolio.exception.ResourceNotFoundException;
import com.purav.portfolio.mapper.ProfileMapper;
import com.purav.portfolio.repository.ProfileRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProfileService {

    private final ProfileRepository profileRepository;
    private final ProfileMapper profileMapper;

    public ProfileService(ProfileRepository profileRepository, ProfileMapper profileMapper) {
        this.profileRepository = profileRepository;
        this.profileMapper = profileMapper;
    }

    @Cacheable(cacheNames = "profile", key = "'current'")
    @Transactional(readOnly = true)
    public ProfileDto getProfile() {
        return profileMapper.toDto(loadProfile());
    }

    @CacheEvict(cacheNames = "profile", allEntries = true)
    @Transactional
    public ProfileDto updateProfile(ProfileUpdateRequest request) {
        Profile profile = loadProfile();
        profileMapper.updateEntity(profile, request);
        Profile saved = profileRepository.saveAndFlush(profile);
        return profileMapper.toDto(saved);
    }

    private Profile loadProfile() {
        return profileRepository.findFirstByOrderByIdAsc()
                .orElseThrow(() -> new ResourceNotFoundException("Profile has not been initialized."));
    }
}
