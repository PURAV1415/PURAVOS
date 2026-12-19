-- =====================================================================
-- PURAV.OS schema (MySQL 8+; also runs on H2 in MySQL compatibility mode)
-- =====================================================================

CREATE TABLE admins (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    username      VARCHAR(60)  NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    role          VARCHAR(30)  NOT NULL DEFAULT 'ADMIN',
    enabled       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT uk_admins_username UNIQUE (username)
);

CREATE TABLE profiles (
    id               BIGINT        NOT NULL AUTO_INCREMENT,
    name             VARCHAR(120)  NOT NULL,
    headline         VARCHAR(160)  NOT NULL,
    identity_line    VARCHAR(255)  NOT NULL,
    tagline          VARCHAR(500)  NOT NULL,
    hero_description VARCHAR(500)  NOT NULL,
    philosophy       VARCHAR(1000) NOT NULL,
    about_text       TEXT          NOT NULL,
    education        VARCHAR(200)  NOT NULL,
    college          VARCHAR(120)  NOT NULL,
    location         VARCHAR(120)  NOT NULL,
    email            VARCHAR(160)  NOT NULL,
    github_url       VARCHAR(500)  NOT NULL,
    linkedin_url     VARCHAR(500)  NOT NULL,
    photo_url        VARCHAR(500),
    updated_at       DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id)
);

CREATE TABLE skills (
    id            BIGINT      NOT NULL AUTO_INCREMENT,
    name          VARCHAR(80) NOT NULL,
    category      VARCHAR(30) NOT NULL,
    display_order INT         NOT NULL DEFAULT 0,
    icon          VARCHAR(50),
    active        BOOLEAN     NOT NULL DEFAULT TRUE,
    PRIMARY KEY (id),
    CONSTRAINT uk_skills_name UNIQUE (name)
);
CREATE INDEX idx_skills_active_order ON skills (active, display_order);

CREATE TABLE projects (
    id                  BIGINT       NOT NULL AUTO_INCREMENT,
    name                VARCHAR(120) NOT NULL,
    slug                VARCHAR(120) NOT NULL,
    short_description   VARCHAR(300) NOT NULL,
    full_description    TEXT         NOT NULL,
    problem_statement   TEXT,
    personal_contribution TEXT,
    github_url          VARCHAR(500),
    demo_url            VARCHAR(500),
    image_url           VARCHAR(500),
    featured            BOOLEAN      NOT NULL DEFAULT FALSE,
    display_order       INT          NOT NULL DEFAULT 0,
    active              BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at          DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at          DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT uk_projects_slug UNIQUE (slug)
);
CREATE INDEX idx_projects_active_order ON projects (active, display_order);

-- Normalized one-to-many technology list for projects (order preserved).
CREATE TABLE project_technologies (
    project_id BIGINT      NOT NULL,
    sort_order INT         NOT NULL,
    technology VARCHAR(60) NOT NULL,
    PRIMARY KEY (project_id, sort_order),
    CONSTRAINT fk_project_technologies_project
        FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE
);

CREATE TABLE experiences (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    title         VARCHAR(150) NOT NULL,
    organization  VARCHAR(150),
    description   TEXT,
    start_date    VARCHAR(20),
    end_date      VARCHAR(20),
    type          VARCHAR(20)  NOT NULL DEFAULT 'LEADERSHIP',
    display_order INT          NOT NULL DEFAULT 0,
    PRIMARY KEY (id)
);
CREATE INDEX idx_experiences_order ON experiences (display_order);

CREATE TABLE achievements (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    title         VARCHAR(180) NOT NULL,
    organization  VARCHAR(150),
    description   TEXT,
    achieved_on   VARCHAR(50),
    display_order INT          NOT NULL DEFAULT 0,
    PRIMARY KEY (id)
);
CREATE INDEX idx_achievements_order ON achievements (display_order);

CREATE TABLE contact_messages (
    id         BIGINT       NOT NULL AUTO_INCREMENT,
    name       VARCHAR(100) NOT NULL,
    email      VARCHAR(160) NOT NULL,
    subject    VARCHAR(150) NOT NULL,
    message    TEXT         NOT NULL,
    created_at DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    is_read    BOOLEAN      NOT NULL DEFAULT FALSE,
    PRIMARY KEY (id)
);
CREATE INDEX idx_contact_messages_created ON contact_messages (created_at);
CREATE INDEX idx_contact_messages_read ON contact_messages (is_read);
