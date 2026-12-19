package com.purav.portfolio.entity;

/**
 * Fixed categories for grouping technical skills on the public portfolio.
 */
public enum SkillCategory {
    PROGRAMMING("Programming"),
    FRONTEND("Frontend"),
    BACKEND("Backend"),
    TOOLS("Tools & Platforms");

    private final String label;

    SkillCategory(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
