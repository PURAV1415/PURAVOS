import type { Achievement, Experience, Profile, Project, Skill } from '../types';

/**
 * Bundled read-only snapshot of the seed content.
 *
 * It is ONLY used when the backend is unreachable AND no previously cached API
 * response exists in localStorage. Whenever it is shown, the UI displays an explicit
 * "offline snapshot" banner — it is never presented as live API data.
 */
export const OFFLINE_SNAPSHOT_AT = 'seed-snapshot-v2';

const ABOUT_TEXT =
  'My curiosity about technology started with video games like Contra and GTA Vice City. I became interested in understanding how computers work, how software is built, and how technology communicates with the world. Over time, that curiosity developed into an interest in building applications that simplify everyday tasks and solve practical problems.';

export const OFFLINE_PROFILE: Profile = {
  id: 1,
  name: 'Purav M Asher',
  headline: 'Developer. Explorer. Problem Solver.',
  identity: 'Computer Science Engineering Student | Developer | Explorer | Problem Solver',
  tagline: 'Passionate to learn new things and a constant explorer of new destinations.',
  heroDescription: 'I build software that turns repetitive tasks into simpler, smarter experiences.',
  philosophy:
    'I believe that almost every repetitive, time-consuming manual task has an opportunity to be simplified through technology.',
  aboutText: ABOUT_TEXT,
  education: 'Third Year Computer Science Engineering Student',
  college: 'Hyderabad Institute of Technology and Management (HITAM)',
  location: 'Hyderabad, India',
  email: 'puravasher1415@gmail.com',
  githubUrl: 'https://github.com/PURAV1415',
  linkedinUrl: 'https://www.linkedin.com/in/purav-m-asher-8807b9325/',
  photoUrl: null,
  updatedAt: OFFLINE_SNAPSHOT_AT,
};

const SKILL_ROWS: Array<[number, string, Skill['category'], number, string]> = [
  [1, 'C', 'PROGRAMMING', 1, 'c'],
  [2, 'Python', 'PROGRAMMING', 2, 'python'],
  [3, 'Java', 'PROGRAMMING', 3, 'java'],
  [4, 'SQL', 'PROGRAMMING', 4, 'sql'],
  [5, 'HTML', 'FRONTEND', 5, 'html'],
  [6, 'CSS', 'FRONTEND', 6, 'css'],
  [7, 'Spring Boot', 'BACKEND', 7, 'spring'],
  [8, 'REST APIs', 'BACKEND', 8, 'api'],
  [9, 'Git', 'TOOLS', 9, 'git'],
  [10, 'GitHub', 'TOOLS', 10, 'github'],
  [11, 'Firebase', 'TOOLS', 11, 'firebase'],
  [12, 'Supabase', 'TOOLS', 12, 'supabase'],
];

const CATEGORY_LABELS: Record<Skill['category'], string> = {
  PROGRAMMING: 'Programming',
  FRONTEND: 'Frontend',
  BACKEND: 'Backend',
  TOOLS: 'Tools & Platforms',
};

export const OFFLINE_SKILLS: Skill[] = SKILL_ROWS.map(([id, name, category, displayOrder, icon]) => ({
  id,
  name,
  category,
  categoryLabel: CATEGORY_LABELS[category],
  displayOrder,
  icon,
  active: true,
}));

export const OFFLINE_PROJECTS: Project[] = [
  {
    id: 1,
    name: 'SyllabusAce',
    slug: 'syllabusace',
    shortDescription:
      'An AI-powered study assistant that transforms syllabus documents into structured, prioritized study plans.',
    fullDescription:
      'SyllabusAce is an AI-powered study assistant designed to help students organize their exam preparation. Users can upload syllabus PDFs, prioritize topics, and plan their revision more effectively. The application aims to simplify syllabus analysis and help students focus on important topics instead of manually organizing their entire preparation.\n\nThis was my first hackathon-winning project and my first deployed application. It has approximately 10–15 active users, and I personally use it as well.',
    problemStatement:
      'Students often struggle to convert lengthy syllabus documents into manageable study plans. Identifying important topics, deciding what to study first, and organizing revision can be time-consuming without structured guidance.',
    personalContribution:
      'Led the project development, contributed to the implementation of its core functionality, worked on the AI-powered study workflow and helped take the project from a hackathon prototype to a deployed application.',
    technologies: ['Next.js', 'TypeScript', 'Genkit', 'Gemini API', 'Firebase App Hosting', 'Tailwind CSS'],
    githubUrl: 'https://github.com/PURAV1415/SyallabusAce',
    demoUrl: 'https://syallabyus-ace.vercel.app/',
    imageUrl: null,
    featured: true,
    displayOrder: 1,
    active: true,
  },
  {
    id: 2,
    name: 'Semantic Plagiarism Detection Agent',
    slug: 'semantic-plagiarism-detection-agent',
    shortDescription:
      'An AI-powered plagiarism detection system designed to identify semantic similarities and paraphrased content beyond exact text matching.',
    fullDescription:
      'The Semantic Plagiarism Detection Agent explores semantic analysis to identify similarities between documents even when the original content has been rewritten or paraphrased. The project uses NLP techniques and locally running language models through Ollama and Qwen to explore document analysis and semantic plagiarism detection.\n\nThe project was developed as an AI-focused solution with an emphasis on identifying similarities in meaning rather than relying exclusively on identical wording.',
    problemStatement:
      'Traditional plagiarism detection systems that rely heavily on exact text matching may fail to identify rewritten or paraphrased content. A semantic approach can help identify similarities in meaning even when the wording differs.',
    personalContribution:
      'Worked on the project concept, document-processing workflow, semantic plagiarism detection approach and local AI model integration using Ollama and Qwen.',
    technologies: ['Python', 'NLP', 'Ollama', 'Qwen', 'Semantic Analysis'],
    githubUrl: null,
    demoUrl: null,
    imageUrl: null,
    featured: false,
    displayOrder: 2,
    active: true,
  },
  {
    id: 3,
    name: 'ArguMentor AI',
    slug: 'argumentor-ai',
    shortDescription:
      'An AI-powered text-based debate and argument analysis platform designed to challenge reasoning and encourage critical thinking.',
    fullDescription:
      'ArguMentor AI provides an interactive text-based debate experience where users can present arguments, explore opposing perspectives and interact with AI-generated responses. The platform aims to help users evaluate arguments, improve their reasoning and develop a better understanding of different viewpoints.',
    problemStatement:
      'People may develop opinions without thoroughly examining opposing perspectives or evaluating the strength of their reasoning. An interactive AI-powered platform can encourage users to question assumptions, examine counterarguments and improve critical thinking.',
    personalContribution:
      'Contributed to developing the application, implementing its AI-powered debate workflow and building the user-facing experience.',
    technologies: ['Next.js', 'Firebase', 'OpenRouter', 'Genkit', 'Tailwind CSS'],
    githubUrl: 'https://github.com/PURAV1415/ArguMentor',
    demoUrl: 'https://argu-mentor-eta.vercel.app',
    imageUrl: null,
    featured: false,
    displayOrder: 3,
    active: true,
  },
  {
    id: 4,
    name: 'Event Management System',
    slug: 'event-management-system',
    shortDescription:
      'A full-stack Java web application for managing events, user registrations and administrative operations.',
    fullDescription:
      'The Event Management System is a team-developed web application that provides a centralized platform for organizing and managing events. Users can authenticate, browse available events and register for them. Administrators can manage event information and participant registrations through administrative functionality.\n\nThe application uses Java-based backend processing and a relational MySQL database to manage application data.',
    problemStatement:
      'Managing events manually can make it difficult to maintain participant records, track registrations and keep event information organized. A centralized event management system helps simplify these processes.',
    personalContribution:
      "Collaborated with a team to build the complete Event Management System. Contributed to the application's development across its frontend, backend and database integration. The project involved implementing core event management and registration functionality.",
    technologies: ['Java', 'Java Servlets', 'JDBC', 'MySQL', 'HTML5', 'CSS3', 'JavaScript', 'Maven', 'Jetty'],
    githubUrl: 'https://github.com/PURAV1415/EVENT-MANAGEMENT-SYSTEM',
    demoUrl: null,
    imageUrl: null,
    featured: false,
    displayOrder: 4,
    active: true,
  },
  {
    id: 5,
    name: 'PREEMINENT',
    slug: 'preeminent',
    shortDescription:
      'A full-stack online examination and practice platform for students preparing for competitive entrance examinations.',
    fullDescription:
      'PREEMINENT is an online examination platform designed to help students prepare for competitive examinations, including JEE Main, JEE Advanced, MHT-CET and NEET UG.\n\nThe platform provides examination-oriented practice experiences, subject-wise content and mock tests. It aims to give students an organized environment to practice questions and assess their preparation.',
    problemStatement:
      'Students preparing for competitive examinations need an organized platform to practice questions, access subject-wise content and evaluate their preparation through mock tests.',
    personalContribution:
      'Contributed to both frontend and backend development, working across the user-facing application and server-side functionality as part of the project team.',
    technologies: ['React', 'Vite', 'TypeScript', 'Express.js', 'Prisma ORM', 'PostgreSQL'],
    githubUrl: 'https://github.com/PURAV1415/PREEMINENT',
    demoUrl: 'https://preeminent-drab.vercel.app',
    imageUrl: null,
    featured: false,
    displayOrder: 5,
    active: true,
  },
];

export const OFFLINE_EXPERIENCES: Experience[] = [
  {
    id: 1,
    title: 'NSS Vice President',
    organization: 'National Service Scheme (NSS)',
    description:
      'Served as Vice President of the National Service Scheme, contributing to student leadership, volunteer coordination and the planning and execution of student-oriented initiatives. Worked with fellow student representatives to support organizational activities and encourage student participation.',
    startDate: '2025',
    endDate: '2026',
    type: 'LEADERSHIP',
    displayOrder: 1,
  },
  {
    id: 2,
    title: 'SSG Student Coordinator – CSE',
    organization: 'SSG',
    description:
      'Served as the Student Coordinator for the Computer Science and Engineering department. Helped coordinate communication between students and faculty, supported student-related activities and contributed to departmental coordination and academic initiatives.',
    startDate: '2025',
    endDate: '2026',
    type: 'LEADERSHIP',
    displayOrder: 2,
  },
  {
    id: 3,
    title: 'HHC Hackathon Club – Co-lead',
    organization: 'HITAM Hackathon Club (HHC)',
    description:
      'Contributed to the leadership and activities of the HITAM Hackathon Club, supporting hackathon planning, team coordination, technical collaboration and student participation in innovation-focused events.',
    startDate: null,
    endDate: null,
    type: 'LEADERSHIP',
    displayOrder: 3,
  },
  {
    id: 4,
    title: 'Full Stack Development Training',
    organization: 'HITAM',
    description:
      'Completed practical Full Stack Development training at HITAM during semesters 2-1 and 2-2, focusing on Java-based backend development and modern web application architecture. Gained practical exposure to Spring Boot, REST APIs, MVC architecture, dependency injection and layered application design.',
    startDate: null,
    endDate: null,
    type: 'TRAINING',
    displayOrder: 4,
  },
];

export const OFFLINE_ACHIEVEMENTS: Achievement[] = [
  {
    id: 1,
    title: '3rd Prize – Frost AI',
    organization: 'GDG HITAM',
    description:
      "Secured 3rd Prize in Frost AI, organized by GDG HITAM. Contributed primarily to the technical development of the team's solution.",
    date: null,
    displayOrder: 1,
  },
  {
    id: 2,
    title: 'Top 12 – HYP 7.0',
    organization: 'HITAM — HYP 7.0',
    description:
      'Selected among the Top 12 teams out of 50 participating teams at HYP 7.0. Contributed as the team leader and technical developer.',
    date: null,
    displayOrder: 2,
  },
  {
    id: 3,
    title: 'SIH Internal Hackathon – 2024',
    organization: 'HITAM',
    description:
      'Participated as a team leader in the Smart India Hackathon 2024 internal selection process, coordinating the team and contributing to problem analysis and solution development.',
    date: '2024',
    displayOrder: 3,
  },
  {
    id: 4,
    title: 'SIH Internal Hackathon – 2025',
    organization: 'HITAM',
    description:
      'Participated as a team leader in the Smart India Hackathon 2025 internal selection process, contributing to problem analysis, technical planning and solution development.',
    date: '2025',
    displayOrder: 4,
  },
];

/** Interest highlights matching the owner-supplied interests. */
export const INTEREST_HIGHLIGHTS: Array<{ title: string; description: string; icon: string }> = [
  { title: 'Full Stack Development', description: 'Exploring how interfaces, APIs and databases fit together.', icon: 'layers' },
  { title: 'Backend Engineering', description: 'Designing the systems and services behind applications.', icon: 'server' },
  { title: 'AI / ML', description: 'Learning how intelligent systems can solve practical problems.', icon: 'sparkles' },
];

/** Verified facts about SyllabusAce that may be highlighted on its featured card. */
export const SYLLABUS_ACE_HIGHLIGHTS: string[] = [
  'First hackathon-winning project',
  'First deployed project',
  '~10–15 active users',
  'Personally used by Purav',
];
