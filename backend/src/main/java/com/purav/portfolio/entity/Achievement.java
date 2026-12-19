package com.purav.portfolio.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "achievements")
public class Achievement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 180)
    private String title;

    @Column(length = 150)
    private String organization;

    @Column(columnDefinition = "TEXT")
    private String description;

    /** Display label for the date/year (e.g. "2024"). Null when not publicly specified. */
    @Column(name = "achieved_on", length = 50)
    private String date;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    protected Achievement() {
        // JPA
    }

    public Achievement(String title, String organization, String description, String date, int displayOrder) {
        this.title = title;
        this.organization = organization;
        this.description = description;
        this.date = date;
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

    public String getDate() {
        return date;
    }

    public void setDate(String date) {
        this.date = date;
    }

    public int getDisplayOrder() {
        return displayOrder;
    }

    public void setDisplayOrder(int displayOrder) {
        this.displayOrder = displayOrder;
    }
}
