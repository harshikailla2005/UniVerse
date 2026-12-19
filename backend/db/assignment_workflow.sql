CREATE TABLE IF NOT EXISTS assignments (
  assignment_id INT AUTO_INCREMENT PRIMARY KEY,
  section_id INT NOT NULL,
  title VARCHAR(160) NOT NULL,
  description VARCHAR(500) NULL,
  due_date DATE NOT NULL,
  max_score DECIMAL(5,2) NOT NULL DEFAULT 100,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_assignment_section_title (section_id, title),
  CONSTRAINT fk_assignment_section FOREIGN KEY (section_id) REFERENCES course_sections(section_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS assignment_submissions (
  submission_id INT AUTO_INCREMENT PRIMARY KEY,
  assignment_id INT NOT NULL,
  student_id INT NOT NULL,
  submitted_at DATETIME NULL,
  status ENUM('pending','submitted','graded') NOT NULL DEFAULT 'pending',
  score DECIMAL(5,2) NULL,
  submission_url VARCHAR(500) NULL,
  UNIQUE KEY uq_assignment_student (assignment_id, student_id),
  CONSTRAINT fk_submission_assignment FOREIGN KEY (assignment_id) REFERENCES assignments(assignment_id) ON DELETE CASCADE,
  CONSTRAINT fk_submission_student FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS assignment_feedback (
  feedback_id INT AUTO_INCREMENT PRIMARY KEY,
  submission_id INT NOT NULL,
  instructor_id INT NOT NULL,
  feedback TEXT NOT NULL,
  score DECIMAL(5,2) NULL,
  sent_to_email VARCHAR(180) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_feedback_submission FOREIGN KEY (submission_id) REFERENCES assignment_submissions(submission_id) ON DELETE CASCADE,
  CONSTRAINT fk_feedback_instructor FOREIGN KEY (instructor_id) REFERENCES instructors(instructor_id) ON DELETE CASCADE
);

INSERT IGNORE INTO assignments (section_id, title, description, due_date)
SELECT cs.section_id,
  CASE c.course_code
    WHEN 'SCI201' THEN 'Chemistry lab analysis'
    WHEN 'SCI302' THEN 'Modern physics research note'
    WHEN 'ART201' THEN 'Aesthetics portfolio study'
    WHEN 'ART302' THEN 'Visual composition project'
    WHEN 'HUM201' THEN 'Modern history source essay'
    WHEN 'HUM302' THEN 'Ethics debate brief'
    WHEN 'COMM201' THEN 'Financial statements workbook'
    WHEN 'COMM302' THEN 'Markets strategy case'
    WHEN 'COMP201' THEN 'Algorithm design problem set'
    WHEN 'COMP302' THEN 'Statistical modeling report'
    WHEN 'ENG201' THEN 'Thermodynamics lab worksheet'
    WHEN 'ENG302' THEN 'Embedded systems design brief'
    WHEN 'MED201' THEN 'Clinical anatomy lab report'
    WHEN 'MED302' THEN 'Diagnostics case study'
    ELSE CONCAT(c.title, ' project')
  END,
  CONCAT('Branch-aligned assessment for ', c.title),
  DATE_ADD(CURDATE(), INTERVAL 7 DAY)
FROM course_sections cs JOIN courses c ON c.course_id=cs.course_id;

INSERT IGNORE INTO assignments (section_id, title, description, due_date)
SELECT cs.section_id, CONCAT(c.course_code, ' reflection and review'), CONCAT('Applied reflection for ', c.title), DATE_ADD(CURDATE(), INTERVAL 14 DAY)
FROM course_sections cs JOIN courses c ON c.course_id=cs.course_id;

INSERT IGNORE INTO assignment_submissions (assignment_id, student_id, submitted_at, status, score)
SELECT a.assignment_id, e.student_id,
  CASE WHEN MOD(a.assignment_id + e.student_id, 3)=0 THEN NOW() ELSE NULL END,
  CASE WHEN MOD(a.assignment_id + e.student_id, 3)=0 THEN 'submitted' ELSE 'pending' END,
  CASE WHEN MOD(a.assignment_id + e.student_id, 5)=0 THEN 76 + MOD(e.student_id, 20) ELSE NULL END
FROM assignments a JOIN enrollments e ON e.section_id=a.section_id AND e.status <> 'dropped';
