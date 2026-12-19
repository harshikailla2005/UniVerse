-- UniVerse engineering branch-aligned course catalog safeguard.
-- Department IDs remain stable so all existing student and faculty links survive.

UPDATE courses SET title = 'Machine Learning Foundations' WHERE course_code = 'AIML201';
UPDATE courses SET title = 'Deep Learning & Computer Vision' WHERE course_code = 'AIML302';
UPDATE courses SET title = 'Statistics for Data Science' WHERE course_code = 'DS201';
UPDATE courses SET title = 'Data Mining & Visualization' WHERE course_code = 'DS302';
UPDATE courses SET title = 'Structural Analysis & Design' WHERE course_code = 'CIV201';
UPDATE courses SET title = 'Surveying & Geomatics' WHERE course_code = 'CIV302';
UPDATE courses SET title = 'Computer Architecture' WHERE course_code = 'CSE201';
UPDATE courses SET title = 'Operating Systems & Networks' WHERE course_code = 'CSE302';
UPDATE courses SET title = 'Web Technologies & Databases' WHERE course_code = 'IT201';
UPDATE courses SET title = 'Cloud Computing & Cybersecurity' WHERE course_code = 'IT302';
UPDATE courses SET title = 'Engineering Mechanics & Thermodynamics' WHERE course_code = 'MEC201';
UPDATE courses SET title = 'Machine Design & Manufacturing' WHERE course_code = 'MEC302';
UPDATE courses SET title = 'Vehicle Dynamics & Engines' WHERE course_code = 'AUT201';
UPDATE courses SET title = 'Automotive Electronics & CAD' WHERE course_code = 'AUT302';
