-- Branch-aware course materials for the UniVerse course workspace.
CREATE TABLE IF NOT EXISTS course_materials (
  material_id INT NOT NULL AUTO_INCREMENT,
  course_id INT NOT NULL,
  title VARCHAR(140) NOT NULL,
  material_type VARCHAR(24) NOT NULL DEFAULT 'Reading',
  description VARCHAR(255) NOT NULL,
  resource_url VARCHAR(500) DEFAULT NULL,
  duration_minutes SMALLINT UNSIGNED DEFAULT NULL,
  published_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (material_id),
  UNIQUE KEY uq_course_material_title (course_id, title),
  KEY idx_material_course (course_id),
  CONSTRAINT fk_material_course FOREIGN KEY (course_id) REFERENCES courses (course_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT IGNORE INTO course_materials (course_id, title, material_type, description, resource_url, duration_minutes)
SELECT c.course_id, m.title, m.material_type, m.description, m.resource_url, m.duration_minutes
FROM courses c
JOIN (
  SELECT 'SCI201' AS code, 'Chemistry foundations workbook' AS title, 'Workbook' AS material_type, 'Reaction patterns, lab safety, and analytical practice.' AS description, 'https://openstax.org/details/books/chemistry-2e' AS resource_url, NULL AS duration_minutes UNION ALL
  SELECT 'SCI201', 'Organic chemistry lab walkthrough', 'Video', 'A guided preparation video for the first chemistry practical.', 'https://www.youtube.com/results?search_query=organic+chemistry+lab+basics', 24 UNION ALL
  SELECT 'SCI302', 'Modern physics reading pack', 'Reading', 'Core notes on electromagnetism, waves, and modern physics.', 'https://openstax.org/details/books/university-physics-volume-2', NULL UNION ALL
  SELECT 'SCI302', 'Electromagnetism problem clinic', 'Video', 'Worked examples for fields, circuits, and wave equations.', 'https://www.youtube.com/results?search_query=electromagnetism+lecture', 31 UNION ALL
  SELECT 'ART201', 'Indian classical music listening guide', 'Audio guide', 'Listening notes covering raga, tala, and aesthetic traditions.', 'https://www.youtube.com/results?search_query=indian+classical+music+introduction', 28 UNION ALL
  SELECT 'ART201', 'Aesthetics seminar notes', 'Reading', 'Discussion prompts for sound, culture, and artistic expression.', 'https://plato.stanford.edu/entries/aesthetic-concept/', NULL UNION ALL
  SELECT 'ART302', 'Visual design studio references', 'Gallery', 'Reference board for sculpture, composition, and visual design.', 'https://www.moma.org/learn/moma_learning/', NULL UNION ALL
  SELECT 'ART302', 'Sculpture techniques demonstration', 'Video', 'Studio demonstrations for form, material, and spatial practice.', 'https://www.youtube.com/results?search_query=sculpture+techniques+studio', 36 UNION ALL
  SELECT 'HUM201', 'Modern Indian history source pack', 'Reading', 'Primary sources and timelines for modern Indian history and society.', 'https://www.nationalarchives.nic.in/', NULL UNION ALL
  SELECT 'HUM201', 'History essay planning clinic', 'Workshop', 'A practical guide to thesis building, evidence, and citations.', 'https://owl.purdue.edu/owl/research_and_citation/index.html', 22 UNION ALL
  SELECT 'HUM302', 'Political philosophy core readings', 'Reading', 'Selected readings on justice, ethics, power, and civic life.', 'https://plato.stanford.edu/entries/political/', NULL UNION ALL
  SELECT 'HUM302', 'Ethics debate preparation', 'Workshop', 'Argument maps and debate prompts for the next seminar.', 'https://iep.utm.edu/ethics/', 19 UNION ALL
  SELECT 'COMM201', 'Accounting and taxation handbook', 'Workbook', 'Practice ledgers, taxation concepts, and financial statements.', 'https://openstax.org/details/books/principles-financial-accounting', NULL UNION ALL
  SELECT 'COMM201', 'Financial reporting case study', 'Case study', 'A guided case for preparing and interpreting company accounts.', 'https://www.youtube.com/results?search_query=financial+accounting+case+study', 27 UNION ALL
  SELECT 'COMM302', 'Corporate finance formula sheet', 'Reference', 'Key valuation, markets, and investment formulas for revision.', 'https://openstax.org/details/books/principles-finance', NULL UNION ALL
  SELECT 'COMM302', 'Markets analysis lab', 'Workshop', 'Hands-on exercises for risk, return, and market decisions.', 'https://www.youtube.com/results?search_query=corporate+finance+markets+lecture', 33 UNION ALL
  SELECT 'COMP201', 'Data structures visual guide', 'Interactive', 'Visual explanations of lists, trees, graphs, and complexity.', 'https://visualgo.net/en', NULL UNION ALL
  SELECT 'COMP201', 'Algorithm practice set', 'Problem set', 'Coding exercises for traversal, sorting, and search techniques.', 'https://open.kattis.com/', NULL UNION ALL
  SELECT 'COMP302', 'Probability and statistics notes', 'Reading', 'Distributions, inference, and modeling notes for the term.', 'https://openstax.org/details/books/introductory-statistics-2e', NULL UNION ALL
  SELECT 'COMP302', 'Statistical modeling lab', 'Workshop', 'Practice interpreting models, residuals, and uncertainty.', 'https://www.youtube.com/results?search_query=statistical+modeling+lecture', 29 UNION ALL
  SELECT 'ENG201', 'Thermodynamics design workbook', 'Workbook', 'Energy systems, mechanics, and engineering problem-solving practice.', 'https://openstax.org/details/books/college-physics-2e', NULL UNION ALL
  SELECT 'ENG201', 'Mechanics lab preparation', 'Video', 'Preparation for the mechanics and materials laboratory session.', 'https://www.youtube.com/results?search_query=engineering+mechanics+lab', 26 UNION ALL
  SELECT 'ENG302', 'Control systems reference notes', 'Reference', 'Feedback, stability, sensors, and embedded control fundamentals.', 'https://www.youtube.com/results?search_query=control+systems+engineering+lecture', NULL UNION ALL
  SELECT 'ENG302', 'Embedded circuits studio brief', 'Workshop', 'Build brief and checklist for the next embedded systems studio.', 'https://www.allaboutcircuits.com/textbook/', 34 UNION ALL
  SELECT 'MED201', 'Human anatomy atlas guide', 'Reading', 'A structured guide to anatomy, physiology, and clinical terminology.', 'https://openstax.org/details/books/anatomy-and-physiology-2e', NULL UNION ALL
  SELECT 'MED201', 'Anatomy lab preparation', 'Video', 'Preparation for the next anatomy practical and observation log.', 'https://www.youtube.com/results?search_query=human+anatomy+lab+introduction', 25 UNION ALL
  SELECT 'MED302', 'Clinical diagnostics casebook', 'Case study', 'Diagnostic reasoning cases for pathology and clinical practice.', 'https://openstax.org/details/books/anatomy-and-physiology-2e', NULL UNION ALL
  SELECT 'MED302', 'Pathology revision clinic', 'Video', 'A revision session on tissue changes, symptoms, and diagnosis.', 'https://www.youtube.com/results?search_query=pathology+lecture+basics', 32
) m ON m.code = c.course_code;
