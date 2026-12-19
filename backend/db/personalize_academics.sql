-- UniVerse academic personalization migration
-- Rebuilds enrollments so every student only receives courses from their department.
-- Also creates varied attendance and assessment data for dashboard metrics.

SET FOREIGN_KEY_CHECKS = 0;
DELETE FROM attendance;
DELETE FROM exam_results;
DELETE FROM examinations;
DELETE FROM enrollments;
SET FOREIGN_KEY_CHECKS = 1;

DROP TEMPORARY TABLE IF EXISTS branch_sections;
CREATE TEMPORARY TABLE branch_sections AS
SELECT c.department_id, cs.section_id, ROW_NUMBER() OVER (
  PARTITION BY c.department_id ORDER BY c.course_id, cs.section_id
) AS branch_course_number
FROM course_sections cs
JOIN courses c ON c.course_id = cs.course_id;

INSERT INTO enrollments (student_id, section_id, status, grade_points)
SELECT
  s.student_id,
  bs.section_id,
  CASE
    WHEN MOD(s.student_id + bs.branch_course_number, 7) = 0 THEN 'dropped'
    WHEN MOD(s.student_id + bs.branch_course_number, 3) = 0 THEN 'completed'
    ELSE 'enrolled'
  END AS status,
  ROUND(2.20 + MOD((s.student_id * 17) + (bs.section_id * 11), 180) / 100, 2) AS grade_points
FROM students s
JOIN branch_sections bs ON bs.department_id = s.department_id
WHERE bs.branch_course_number <= 2;

INSERT INTO attendance (enrollment_id, session_date, status, remarks)
SELECT
  e.enrollment_id,
  dates.session_date,
  CASE MOD((e.student_id * 13) + (e.enrollment_id * 7) + dates.session_number, 20)
    WHEN 0 THEN 'absent'
    WHEN 1 THEN 'absent'
    WHEN 2 THEN 'late'
    WHEN 3 THEN 'excused'
    ELSE 'present'
  END AS status,
  NULL
FROM enrollments e
JOIN (
  SELECT 1 AS session_number, DATE('2026-11-02') AS session_date UNION ALL
  SELECT 2, DATE('2026-11-09') UNION ALL
  SELECT 3, DATE('2026-11-16') UNION ALL
  SELECT 4, DATE('2026-11-23') UNION ALL
  SELECT 5, DATE('2026-11-30') UNION ALL
  SELECT 6, DATE('2026-12-07') UNION ALL
  SELECT 7, DATE('2026-12-11')
) dates ON 1 = 1
WHERE e.status <> 'dropped';

UPDATE attendance a
JOIN enrollments e ON e.enrollment_id = a.enrollment_id
SET a.status = CASE MOD((e.student_id * 3) + DAY(a.session_date) + e.enrollment_id, 10)
  WHEN 0 THEN 'absent'
  WHEN 1 THEN 'absent'
  WHEN 2 THEN 'late'
  WHEN 3 THEN 'excused'
  ELSE 'present'
END;

INSERT INTO examinations (section_id, title, exam_type, exam_date, max_score, weight_percent, room)
SELECT section_id, 'Midterm Assessment', 'midterm', DATE('2026-11-18'), 100, 40, room
FROM course_sections;

INSERT INTO examinations (section_id, title, exam_type, exam_date, max_score, weight_percent, room)
SELECT section_id, 'Final Assessment', 'final', DATE('2026-12-18'), 100, 60, room
FROM course_sections;

INSERT INTO exam_results (exam_id, enrollment_id, score_obtained, remarks)
SELECT
  ex.exam_id,
  e.enrollment_id,
  ROUND(54 + MOD((e.student_id * 19) + (ex.exam_id * 7), 43), 2) AS score_obtained,
  CASE
    WHEN MOD((e.student_id * 19) + ex.exam_id, 5) = 0 THEN 'Strong improvement'
    WHEN MOD((e.student_id * 19) + ex.exam_id, 5) = 1 THEN 'Consistent work'
    ELSE NULL
  END
FROM examinations ex
JOIN enrollments e ON e.section_id = ex.section_id
WHERE e.status <> 'dropped';

DROP TEMPORARY TABLE branch_sections;
