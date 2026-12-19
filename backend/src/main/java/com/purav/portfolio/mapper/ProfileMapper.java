package com.purav.portfolio.mapper;

import com.purav.portfolio.dto.ProfileDto;
import com.purav.portfolio.dto.ProfileUpdateRequest;
import com.purav.portfolio.entity.Profile;
import org.springframework.stereotype.Component;

@Component
public class ProfileMapper {

    public ProfileDto toDto(Profile profile) {
        return new ProfileDto(
                profile.getId(),
                profile.getName(),
                profile.getHeadline(),
                profile.getIdentity(),
                profile.getTagline(),
                profile.getHeroDescription(),
                profile.getPhilosophy(),
                profile.getAboutText(),
                profile.getEducation(),
                profile.getCollege(),
                profile.getLocation(),
                profile.getEmail(),
                profile.getGithubUrl(),
                profile.getLinkedinUrl(),
                profile.getPhotoUrl(),
                profile.getUpdatedAt()
        );
    }

    public void updateEntity(Profile profile, ProfileUpdateRequest request) {
        profile.setName(request.name().trim());
        profile.setHeadline(request.headline().trim());
        profile.setIdentity(request.identity().trim());
        profile.setTagline(request.tagline().trim());
        profile.setHeroDescription(request.heroDescription().trim());
        profile.setPhilosophy(request.philosophy().trim());
        profile.setAboutText(request.aboutText().trim());
        profile.setEducation(request.education().trim());
        profile.setCollege(request.college().trim());
        profile.setLocation(request.location().trim());
        profile.setEmail(request.email().trim());
        profile.setGithubUrl(request.githubUrl().trim());
        profile.setLinkedinUrl(request.linkedinUrl().trim());
        profile.setPhotoUrl(normalizeOptional(request.photoUrl()));
    }

    private String normalizeOptional(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
