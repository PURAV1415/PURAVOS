-- =====================================================================
-- Initial portfolio content (verified information only).
-- Idempotent: ON DUPLICATE KEY UPDATE id = id makes every insert a no-op
-- when the row already exists, so administrator-managed edits are never
-- overwritten and the migration is safe to re-run against a populated DB.
-- Missing details are stored as clearly marked "[Editable placeholder ...]".
-- =====================================================================

-- ---------------------------------------------------------------------
-- Profile
-- ---------------------------------------------------------------------
INSERT INTO profiles (id, name, headline, identity_line, tagline, hero_description, philosophy, about_text,
                      education, college, location, email, github_url, linkedin_url, photo_url)
VALUES (1,
        'Purav M Asher',
        'Developer. Explorer. Problem Solver.',
        'Computer Science Engineering Student | Developer | Explorer | Problem Solver',
        'Passionate to learn new things and a constant explorer of new destinations.',
        'I build software that turns repetitive tasks into simpler, smarter experiences.',
        'I believe that almost every repetitive, time-consuming manual task has an opportunity to be simplified through technology.',
        'My curiosity about technology started with video games like Contra and GTA Vice City. I was always fascinated by how these games were created, how computers processed information, and how different systems communicated with each other. That curiosity gradually turned into an interest in programming and software development.

I believe that almost every repetitive, time-consuming manual task has an opportunity to be simplified through technology. That''s what drives me to build applications that solve practical problems and make everyday life easier.

Currently pursuing Computer Science Engineering at HITAM, I''m exploring Full Stack Development, Backend Engineering, and AI/ML while continuously learning, experimenting, and turning ideas into working projects.

I enjoy exploring new technologies, collaborating with people, participating in hackathons, and discovering new places along the way.',
        'Third Year Computer Science Engineering Student',
        'HITAM',
        'Hyderabad, India',
        'puravasher1415@gmail.com',
        'https://github.com/PURAV1415',
        'https://www.linkedin.com/in/purav-m-asher-8807b9325/',
        NULL)
ON DUPLICATE KEY UPDATE id = id;

-- ---------------------------------------------------------------------
-- Skills (verified skills only, grouped by category)
-- ---------------------------------------------------------------------
INSERT INTO skills (id, name, category, display_order, icon, active) VALUES
    (1,  'C',           'PROGRAMMING', 1,  'c',        TRUE),
    (2,  'Python',      'PROGRAMMING', 2,  'python',   TRUE),
    (3,  'Java',        'PROGRAMMING', 3,  'java',     TRUE),
    (4,  'SQL',         'PROGRAMMING', 4,  'sql',      TRUE),
    (5,  'HTML',        'FRONTEND',    5,  'html',     TRUE),
    (6,  'CSS',         'FRONTEND',    6,  'css',      TRUE),
    (7,  'Spring Boot', 'BACKEND',     7,  'spring',   TRUE),
    (8,  'REST APIs',   'BACKEND',     8,  'api',      TRUE),
    (9,  'Git',         'TOOLS',       9,  'git',      TRUE),
    (10, 'GitHub',      'TOOLS',       10, 'github',   TRUE),
    (11, 'Firebase',    'TOOLS',       11, 'firebase', TRUE),
    (12, 'Supabase',    'TOOLS',       12, 'supabase', TRUE)
ON DUPLICATE KEY UPDATE id = id;

-- ---------------------------------------------------------------------
-- Projects (fixed order: SyllabusAce first / featured, PREEMINENT last)
-- Unverified details are intentionally left as editable placeholders.
-- ---------------------------------------------------------------------
INSERT INTO projects (id, name, slug, short_description, full_description, problem_statement,
                      personal_contribution, github_url, demo_url, image_url, featured, display_order, active)
VALUES
    (1,
     'SyllabusAce',
     'syllabusace',
     'First hackathon-winning and first deployed project — used by approximately 10–15 active users, including Purav himself.',
     'SyllabusAce is Purav''s first hackathon-winning project and his first deployed project. It is actively used by approximately 10–15 users, and Purav personally uses the application.

[Editable placeholder — add more details about SyllabusAce in the admin dashboard.]',
     '[Editable placeholder — describe the problem SyllabusAce solves.]',
     '[Editable placeholder — describe Purav''s personal contribution to SyllabusAce.]',
     NULL, NULL, NULL, TRUE, 1, TRUE),

    (2,
     'Semantic Plagiarism Detection Agent',
     'semantic-plagiarism-detection-agent',
     'Editable placeholder — add a short description for Semantic Plagiarism Detection Agent.',
     '[Editable placeholder — add a detailed description for Semantic Plagiarism Detection Agent.]',
     '[Editable placeholder — describe the problem this project solves.]',
     '[Editable placeholder — describe personal contribution to this project.]',
     NULL, NULL, NULL, FALSE, 2, TRUE),

    (3,
     'ArguMentor AI',
     'argumentor-ai',
     'Editable placeholder — add a short description for ArguMentor AI.',
     '[Editable placeholder — add a detailed description for ArguMentor AI.]',
     '[Editable placeholder — describe the problem this project solves.]',
     '[Editable placeholder — describe personal contribution to this project.]',
     NULL, NULL, NULL, FALSE, 3, TRUE),

    (4,
     'Event Management System',
     'event-management-system',
     'Editable placeholder — add a short description for Event Management System.',
     '[Editable placeholder — add a detailed description for Event Management System.]',
     '[Editable placeholder — describe the problem this project solves.]',
     '[Editable placeholder — describe personal contribution to this project.]',
     NULL, NULL, NULL, FALSE, 4, TRUE),

    (5,
     'PREEMINENT',
     'preeminent',
     'Editable placeholder — add a short description for PREEMINENT.',
     '[Editable placeholder — add a detailed description for PREEMINENT.]',
     '[Editable placeholder — describe the problem this project solves.]',
     '[Editable placeholder — describe personal contribution to this project.]',
     NULL, NULL, NULL, FALSE, 5, TRUE)
ON DUPLICATE KEY UPDATE id = id;

-- ---------------------------------------------------------------------
-- Experience timeline (leadership + training; no invented dates)
-- ---------------------------------------------------------------------
INSERT INTO experiences (id, title, organization, description, start_date, end_date, type, display_order) VALUES
    (1, 'NSS Vice President', 'NSS',
     '[Editable placeholder — add responsibilities and impact for this role.]',
     '2025', '2026', 'LEADERSHIP', 1),
    (2, 'SSG Student Coordinator – CSE', 'SSG',
     '[Editable placeholder — add responsibilities and impact for this role.]',
     '2025', '2026', 'LEADERSHIP', 2),
    (3, 'HHC Hackathon Club – Co-lead / Leadership Involvement', 'HHC Hackathon Club',
     '[Editable placeholder — add responsibilities and impact for this role.]',
     NULL, NULL, 'LEADERSHIP', 3),
    (4, 'Full Stack Development Training', 'HITAM',
     '[Editable placeholder — add details about the Full Stack Development Training at HITAM.]',
     NULL, NULL, 'TRAINING', 4)
ON DUPLICATE KEY UPDATE id = id;

-- ---------------------------------------------------------------------
-- Achievements (verified only; no invented dates)
-- ---------------------------------------------------------------------
INSERT INTO achievements (id, title, organization, description, achieved_on, display_order) VALUES
    (1, '3rd Prize – Frost AI', 'GDG HITAM',
     '[Editable placeholder — add details about this award.]', NULL, 1),
    (2, 'Top 12 – HYP 8.0', NULL,
     '[Editable placeholder — add details about this achievement.]', NULL, 2),
    (3, 'SIH Internal Hackathon – 2024', NULL,
     '[Editable placeholder — add details about this hackathon.]', '2024', 3),
    (4, 'SIH Internal Hackathon – 2025', NULL,
     '[Editable placeholder — add details about this hackathon.]', '2025', 4)
ON DUPLICATE KEY UPDATE id = id;
