-- =====================================================================
-- Training timeline accuracy: the Full Stack Development Training at HITAM
-- took place during semesters 2-1 and 2-2. Exact calendar dates remain unset
-- (NULL) until supplied. Guarded: only touches the V3-seeded description.
-- =====================================================================
UPDATE experiences
SET description = 'Completed practical Full Stack Development training at HITAM during semesters 2-1 and 2-2, focusing on Java-based backend development and modern web application architecture. Gained practical exposure to Spring Boot, REST APIs, MVC architecture, dependency injection and layered application design.'
WHERE id = 4
  AND title = 'Full Stack Development Training'
  AND description = 'Completed practical Full Stack Development training at HITAM, focusing on Java-based backend development and modern web application architecture. Gained practical exposure to Spring Boot, REST APIs, MVC architecture, dependency injection and layered application design.';
