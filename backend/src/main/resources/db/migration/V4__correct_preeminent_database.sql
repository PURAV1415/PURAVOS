-- =====================================================================
-- PREEMINENT database technology correction.
--
-- Inspected the public repository PURAV1415/PREEMINENT (without modifying it):
-- its current prisma/schema.prisma declares provider = "postgresql" (Supabase),
-- while schema.local.prisma / docker-compose.yml keep a local MySQL option.
-- The portfolio previously listed MySQL; correct the seeded chip to PostgreSQL.
-- Guarded: only touches the seeded row while it still holds 'MySQL'.
-- =====================================================================
UPDATE project_technologies
SET technology = 'PostgreSQL'
WHERE project_id = (SELECT id FROM projects WHERE slug = 'preeminent')
  AND sort_order = 5
  AND technology = 'MySQL';
