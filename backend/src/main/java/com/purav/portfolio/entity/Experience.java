package com.purav.portfolio.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Leadership role or training entry shown on the experience timeline.
 */
@Entity
@Table(name = "experiences")
public class Experience {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String title;

    @Column(length = 150)
    private String organization;

    @Column(columnDefinition = "TEXT")
    private String description;

    /**
     * Free-form period labels (e.g. "2025", "2026", "Present") because verified
     * information is only available at year granularity. Null means "not specified".
     */
    @Column(name = "start_date", length = 20)
    private String startDate;

    @Column(name = "end_date", length = 20)
    private String endDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ExperienceType type = ExperienceType.LEADERSHIP;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    protected Experience() {
        // JPA
    }

    public Experience(String title, String organization, String description, String startDate, String endDate,
                      ExperienceType type, int displayOrder) {
        this.title = title;
        this.organization = organization;
        this.description = description;
        this.startDate = startDate;
        this.endDate = endDate;
        this.type = type == null ? ExperienceType.LEADERSHIP : type;
        this.displayOrder = displayOrder;
    }

    public Long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getOrganization() {
        return organization;
    }

    public void setOrganization(String organization) {
        this.organization = organization;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getStartDate() {
        return startDate;
    }

    public void setStartDate(String startDate) {
        this.startDate = startDate;
    }

    public String getEndDate() {
        return endDate;
    }

    public void setEndDate(String endDate) {
        this.endDate = endDate;
    }

    public ExperienceType getType() {
        return type;
    }

    public void setType(ExperienceType type) {
        this.type = type == null ? ExperienceType.LEADERSHIP : type;
    }

    public int getDisplayOrder() {
        return displayOrder;
    }

    public void setDisplayOrder(int displayOrder) {
        this.displayOrder = displayOrder;
    }
}
