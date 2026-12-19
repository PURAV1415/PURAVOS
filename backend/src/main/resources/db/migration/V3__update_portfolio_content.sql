-- =====================================================================
-- Owner-supplied final portfolio content.
--
-- V2 is kept byte-for-byte unchanged (Flyway checksum stability for databases
-- created from the earlier build). This migration upgrades the V2 placeholder
-- seed rows to the owner-supplied content in one pass.
--
-- Guarded updates: every UPDATE only touches a row that still holds the original
-- seeded value (placeholder text, or V2's SyllabusAce opening paragraph for the
-- profile), so content already edited through the admin dashboard is never
-- overwritten. Project technologies are inserted before the project rows are
-- updated, while the original seeded short description is still in place.
--
-- Intentionally left empty (NULL): profiles.photo_url (profile photo URL),
-- projects.image_url (real screenshots) and unconfirmed dates (achievements 1
-- and 2, experiences 3 and 4).
-- =====================================================================

-- ---------------------------------------------------------------------
-- Profile
-- ---------------------------------------------------------------------
UPDATE profiles
SET identity_line   = 'Computer Science Engineering Student | Developer | Explorer | Problem Solver',
    tagline         = 'Passionate to learn new things and a constant explorer of new destinations.',
    hero_description = 'I build software that turns repetitive tasks into simpler, smarter experiences.',
    about_text      = 'My curiosity about technology started with video games like Contra and GTA Vice City. I became interested in understanding how computers work, how software is built, and how technology communicates with the world. Over time, that curiosity developed into an interest in building applications that simplify everyday tasks and solve practical problems.',
    education       = 'Third Year Computer Science Engineering Student',
    college         = 'Hyderabad Institute of Technology and Management (HITAM)',
    location        = 'Hyderabad, India'
WHERE id = 1
  AND about_text LIKE 'My curiosity about technology started with video games like Contra and GTA Vice City. I was always%';

-- ---------------------------------------------------------------------
-- Project technologies (sort_order is 0-based, as Hibernate @OrderColumn expects).
-- Inserted only for projects that still carry one of the original V2 seed values.
-- ---------------------------------------------------------------------
INSERT INTO project_technologies (project_id, sort_order, technology)
SELECT s.project_id, s.sort_order, s.technology
FROM (
    SELECT 1 AS project_id, 0 AS sort_order, 'Next.js' AS technology
    UNION ALL SELECT 1, 1, 'TypeScript'
    UNION ALL SELECT 1, 2, 'Genkit'
    UNION ALL SELECT 1, 3, 'Gemini API'
    UNION ALL SELECT 1, 4, 'Firebase App Hosting'
    UNION ALL SELECT 1, 5, 'Tailwind CSS'
    UNION ALL SELECT 2, 0, 'Python'
    UNION ALL SELECT 2, 1, 'NLP'
    UNION ALL SELECT 2, 2, 'Ollama'
    UNION ALL SELECT 2, 3, 'Qwen'
    UNION ALL SELECT 2, 4, 'Semantic Analysis'
    UNION ALL SELECT 3, 0, 'Next.js'
    UNION ALL SELECT 3, 1, 'Firebase'
    UNION ALL SELECT 3, 2, 'OpenRouter'
    UNION ALL SELECT 3, 3, 'Genkit'
    UNION ALL SELECT 3, 4, 'Tailwind CSS'
    UNION ALL SELECT 4, 0, 'Java'
    UNION ALL SELECT 4, 1, 'Java Servlets'
    UNION ALL SELECT 4, 2, 'JDBC'
    UNION ALL SELECT 4, 3, 'MySQL'
    UNION ALL SELECT 4, 4, 'HTML5'
    UNION ALL SELECT 4, 5, 'CSS3'
    UNION ALL SELECT 4, 6, 'JavaScript'
    UNION ALL SELECT 4, 7, 'Maven'
    UNION ALL SELECT 4, 8, 'Jetty'
    UNION ALL SELECT 5, 0, 'React'
    UNION ALL SELECT 5, 1, 'Vite'
    UNION ALL SELECT 5, 2, 'TypeScript'
    UNION ALL SELECT 5, 3, 'Express.js'
    UNION ALL SELECT 5, 4, 'Prisma ORM'
    UNION ALL SELECT 5, 5, 'MySQL'
) AS s
JOIN projects p ON p.id = s.project_id
WHERE p.short_description IN (
    'First hackathon-winning and first deployed project — used by approximately 10–15 active users, including Purav himself.',
    'Editable placeholder — add a short description for Semantic Plagiarism Detection Agent.',
    'Editable placeholder — add a short description for ArguMentor AI.',
    'Editable placeholder — add a short description for Event Management System.',
    'Editable placeholder — add a short description for PREEMINENT.'
)
  AND NOT EXISTS (
      SELECT 1 FROM project_technologies t WHERE t.project_id = s.project_id
  );

-- ---------------------------------------------------------------------
-- Project 1 — SyllabusAce
-- Repository URL corrected to the public repo name (PURAV1415/SyallabusAce).
-- ---------------------------------------------------------------------
UPDATE projects
SET short_description     = 'An AI-powered study assistant that transforms syllabus documents into structured, prioritized study plans.',
    full_description      = 'SyllabusAce is an AI-powered study assistant designed to help students organize their exam preparation. Users can upload syllabus PDFs, prioritize topics, and plan their revision more effectively. The application aims to simplify syllabus analysis and help students focus on important topics instead of manually organizing their entire preparation.

This was my first hackathon-winning project and my first deployed application. It has approximately 10–15 active users, and I personally use it as well.',
    problem_statement     = 'Students often struggle to convert lengthy syllabus documents into manageable study plans. Identifying important topics, deciding what to study first, and organizing revision can be time-consuming without structured guidance.',
    personal_contribution = 'Led the project development, contributed to the implementation of its core functionality, worked on the AI-powered study workflow and helped take the project from a hackathon prototype to a deployed application.',
    github_url            = 'https://github.com/PURAV1415/SyallabusAce',
    demo_url              = 'https://syallabyus-ace.vercel.app/'
WHERE id = 1
  AND slug = 'syllabusace'
  AND short_description = 'First hackathon-winning and first deployed project — used by approximately 10–15 active users, including Purav himself.';

-- ---------------------------------------------------------------------
-- Project 2 — Semantic Plagiarism Detection Agent (no public repository/demo)
-- ---------------------------------------------------------------------
UPDATE projects
SET short_description     = 'An AI-powered plagiarism detection system designed to identify semantic similarities and paraphrased content beyond exact text matching.',
    full_description      = 'The Semantic Plagiarism Detection Agent explores semantic analysis to identify similarities between documents even when the original content has been rewritten or paraphrased. The project uses NLP techniques and locally running language models through Ollama and Qwen to explore document analysis and semantic plagiarism detection.

The project was developed as an AI-focused solution with an emphasis on identifying similarities in meaning rather than relying exclusively on identical wording.',
    problem_statement     = 'Traditional plagiarism detection systems that rely heavily on exact text matching may fail to identify rewritten or paraphrased content. A semantic approach can help identify similarities in meaning even when the wording differs.',
    personal_contribution = 'Worked on the project concept, document-processing workflow, semantic plagiarism detection approach and local AI model integration using Ollama and Qwen.',
    github_url            = NULL,
    demo_url              = NULL
WHERE id = 2
  AND slug = 'semantic-plagiarism-detection-agent'
  AND short_description = 'Editable placeholder — add a short description for Semantic Plagiarism Detection Agent.';

-- ---------------------------------------------------------------------
-- Project 3 — ArguMentor AI
-- ---------------------------------------------------------------------
UPDATE projects
SET short_description     = 'An AI-powered text-based debate and argument analysis platform designed to challenge reasoning and encourage critical thinking.',
    full_description      = 'ArguMentor AI provides an interactive text-based debate experience where users can present arguments, explore opposing perspectives and interact with AI-generated responses. The platform aims to help users evaluate arguments, improve their reasoning and develop a better understanding of different viewpoints.',
    problem_statement     = 'People may develop opinions without thoroughly examining opposing perspectives or evaluating the strength of their reasoning. An interactive AI-powered platform can encourage users to question assumptions, examine counterarguments and improve critical thinking.',
    personal_contribution = 'Contributed to developing the application, implementing its AI-powered debate workflow and building the user-facing experience.',
    github_url            = 'https://github.com/PURAV1415/ArguMentor',
    demo_url              = 'https://argu-mentor-eta.vercel.app'
WHERE id = 3
  AND slug = 'argumentor-ai'
  AND short_description = 'Editable placeholder — add a short description for ArguMentor AI.';

-- ---------------------------------------------------------------------
-- Project 4 — Event Management System (team project; no demo link)
-- ---------------------------------------------------------------------
UPDATE projects
SET short_description     = 'A full-stack Java web application for managing events, user registrations and administrative operations.',
    full_description      = 'The Event Management System is a team-developed web application that provides a centralized platform for organizing and managing events. Users can authenticate, browse available events and register for them. Administrators can manage event information and participant registrations through administrative functionality.

The application uses Java-based backend processing and a relational MySQL database to manage application data.',
    problem_statement     = 'Managing events manually can make it difficult to maintain participant records, track registrations and keep event information organized. A centralized event management system helps simplify these processes.',
    personal_contribution = 'Collaborated with a team to build the complete Event Management System. Contributed to the application''s development across its frontend, backend and database integration. The project involved implementing core event management and registration functionality.',
    github_url            = 'https://github.com/PURAV1415/EVENT-MANAGEMENT-SYSTEM',
    demo_url              = NULL
WHERE id = 4
  AND slug = 'event-management-system'
  AND short_description = 'Editable placeholder — add a short description for Event Management System.';

-- ---------------------------------------------------------------------
-- Project 5 — PREEMINENT (team project)
-- ---------------------------------------------------------------------
UPDATE projects
SET short_description     = 'A full-stack online examination and practice platform for students preparing for competitive entrance examinations.',
    full_description      = 'PREEMINENT is an online examination platform designed to help students prepare for competitive examinations, including JEE Main, JEE Advanced, MHT-CET and NEET UG.

The platform provides examination-oriented practice experiences, subject-wise content and mock tests. It aims to give students an organized environment to practice questions and assess their preparation.',
    problem_statement     = 'Students preparing for competitive examinations need an organized platform to practice questions, access subject-wise content and evaluate their preparation through mock tests.',
    personal_contribution = 'Contributed to both frontend and backend development, working across the user-facing application and server-side functionality as part of the project team.',
    github_url            = 'https://github.com/PURAV1415/PREEMINENT',
    demo_url              = 'https://preeminent-drab.vercel.app'
WHERE id = 5
  AND slug = 'preeminent'
  AND short_description = 'Editable placeholder — add a short description for PREEMINENT.';

-- ---------------------------------------------------------------------
-- Experience timeline
-- ---------------------------------------------------------------------
UPDATE experiences
SET title        = 'NSS Vice President',
    organization = 'National Service Scheme (NSS)',
    description  = 'Served as Vice President of the National Service Scheme, contributing to student leadership, volunteer coordination and the planning and execution of student-oriented initiatives. Worked with fellow student representatives to support organizational activities and encourage student participation.',
    start_date   = '2025',
    end_date     = '2026'
WHERE id = 1
  AND description = '[Editable placeholder — add responsibilities and impact for this role.]';

UPDATE experiences
SET title        = 'SSG Student Coordinator – CSE',
    organization = 'SSG',
    description  = 'Served as the Student Coordinator for the Computer Science and Engineering department. Helped coordinate communication between students and faculty, supported student-related activities and contributed to departmental coordination and academic initiatives.',
    start_date   = '2025',
    end_date     = '2026'
WHERE id = 2
  AND description = '[Editable placeholder — add responsibilities and impact for this role.]';

UPDATE experiences
SET title        = 'HHC Hackathon Club – Co-lead',
    organization = 'HITAM Hackathon Club (HHC)',
    description  = 'Contributed to the leadership and activities of the HITAM Hackathon Club, supporting hackathon planning, team coordination, technical collaboration and student participation in innovation-focused events.',
    start_date   = NULL,
    end_date     = NULL
WHERE id = 3
  AND description = '[Editable placeholder — add responsibilities and impact for this role.]';

UPDATE experiences
SET title        = 'Full Stack Development Training',
    organization = 'HITAM',
    description  = 'Completed practical Full Stack Development training at HITAM, focusing on Java-based backend development and modern web application architecture. Gained practical exposure to Spring Boot, REST APIs, MVC architecture, dependency injection and layered application design.',
    start_date   = NULL,
    end_date     = NULL
WHERE id = 4
  AND description = '[Editable placeholder — add details about the Full Stack Development Training at HITAM.]';

-- ---------------------------------------------------------------------
-- Achievements (internal-round SIH participation only; HYP 7.0, not 8.0)
-- ---------------------------------------------------------------------
UPDATE achievements
SET title        = '3rd Prize – Frost AI',
    organization = 'GDG HITAM',
    description  = 'Secured 3rd Prize in Frost AI, organized by GDG HITAM. Contributed primarily to the technical development of the team''s solution.',
    achieved_on  = NULL
WHERE id = 1
  AND description = '[Editable placeholder — add details about this award.]';

UPDATE achievements
SET title        = 'Top 12 – HYP 7.0',
    organization = 'HITAM — HYP 7.0',
    description  = 'Selected among the Top 12 teams out of 50 participating teams at HYP 7.0. Contributed as the team leader and technical developer.',
    achieved_on  = NULL
WHERE id = 2
  AND description = '[Editable placeholder — add details about this achievement.]';

UPDATE achievements
SET title        = 'SIH Internal Hackathon – 2024',
    organization = 'HITAM',
    description  = 'Participated as a team leader in the Smart India Hackathon 2024 internal selection process, coordinating the team and contributing to problem analysis and solution development.',
    achieved_on  = '2024'
WHERE id = 3
  AND description = '[Editable placeholder — add details about this hackathon.]';

UPDATE achievements
SET title        = 'SIH Internal Hackathon – 2025',
    organization = 'HITAM',
    description  = 'Participated as a team leader in the Smart India Hackathon 2025 internal selection process, contributing to problem analysis, technical planning and solution development.',
    achieved_on  = '2025'
WHERE id = 4
  AND description = '[Editable placeholder — add details about this hackathon.]';
