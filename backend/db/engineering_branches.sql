-- UniVerse engineering branch migration.
-- Existing department IDs are preserved so all students, faculty, enrollments,
-- attendance, grades, materials, and assignments remain linked correctly.
UPDATE departments SET name = 'AIML' WHERE department_id = 1;
UPDATE departments SET name = 'Data Science' WHERE department_id = 2;
UPDATE departments SET name = 'Civil Engineering' WHERE department_id = 3;
UPDATE departments SET name = 'Computer Engineering' WHERE department_id = 4;
UPDATE departments SET name = 'Information Technology' WHERE department_id = 5;
UPDATE departments SET name = 'Mechanical Engineering' WHERE department_id = 6;
UPDATE departments SET name = 'Automobile Engineering' WHERE department_id = 7;

UPDATE courses SET course_code = 'AIML201', title = 'Machine Learning Foundations' WHERE course_id = 1;
UPDATE courses SET course_code = 'AIML302', title = 'Deep Learning & Computer Vision' WHERE course_id = 2;
UPDATE courses SET course_code = 'DS201', title = 'Statistics for Data Science' WHERE course_id = 3;
UPDATE courses SET course_code = 'DS302', title = 'Data Mining & Visualization' WHERE course_id = 4;
UPDATE courses SET course_code = 'CIV201', title = 'Structural Analysis & Design' WHERE course_id = 5;
UPDATE courses SET course_code = 'CIV302', title = 'Surveying & Geomatics' WHERE course_id = 6;
UPDATE courses SET course_code = 'CSE201', title = 'Computer Architecture' WHERE course_id = 7;
UPDATE courses SET course_code = 'CSE302', title = 'Operating Systems & Networks' WHERE course_id = 8;
UPDATE courses SET course_code = 'IT201', title = 'Web Technologies & Databases' WHERE course_id = 9;
UPDATE courses SET course_code = 'IT302', title = 'Cloud Computing & Cybersecurity' WHERE course_id = 10;
UPDATE courses SET course_code = 'MEC201', title = 'Engineering Mechanics & Thermodynamics' WHERE course_id = 11;
UPDATE courses SET course_code = 'MEC302', title = 'Machine Design & Manufacturing' WHERE course_id = 12;
UPDATE courses SET course_code = 'AUT201', title = 'Vehicle Dynamics & Engines' WHERE course_id = 13;
UPDATE courses SET course_code = 'AUT302', title = 'Automotive Electronics & CAD' WHERE course_id = 14;

UPDATE course_materials SET title = 'Machine learning foundations workbook' WHERE material_id = 1;
UPDATE course_materials SET title = 'Model training lab walkthrough' WHERE material_id = 2;
UPDATE course_materials SET title = 'Deep learning reading pack' WHERE material_id = 3;
UPDATE course_materials SET title = 'Computer vision problem clinic' WHERE material_id = 4;
UPDATE course_materials SET title = 'Statistical analysis guide' WHERE material_id = 5;
UPDATE course_materials SET title = 'Data visualization seminar notes' WHERE material_id = 6;
UPDATE course_materials SET title = 'Structural design references' WHERE material_id = 7;
UPDATE course_materials SET title = 'Surveying techniques demonstration' WHERE material_id = 8;
UPDATE course_materials SET title = 'Structural analysis source pack' WHERE material_id = 9;
UPDATE course_materials SET title = 'Civil design planning clinic' WHERE material_id = 10;
UPDATE course_materials SET title = 'Computer architecture core readings' WHERE material_id = 11;
UPDATE course_materials SET title = 'Operating systems lab preparation' WHERE material_id = 12;
UPDATE course_materials SET title = 'Computer networks handbook' WHERE material_id = 13;
UPDATE course_materials SET title = 'Systems programming case study' WHERE material_id = 14;
UPDATE course_materials SET title = 'Web development reference guide' WHERE material_id = 15;
UPDATE course_materials SET title = 'Cloud deployment lab' WHERE material_id = 16;
UPDATE course_materials SET title = 'Database design visual guide' WHERE material_id = 17;
UPDATE course_materials SET title = 'Cybersecurity practice set' WHERE material_id = 18;
UPDATE course_materials SET title = 'Engineering mechanics workbook' WHERE material_id = 19;
UPDATE course_materials SET title = 'Thermodynamics lab preparation' WHERE material_id = 20;
UPDATE course_materials SET title = 'Machine design reference notes' WHERE material_id = 21;
UPDATE course_materials SET title = 'Manufacturing process studio' WHERE material_id = 22;
UPDATE course_materials SET title = 'Vehicle dynamics guide' WHERE material_id = 23;
UPDATE course_materials SET title = 'Engine systems lab brief' WHERE material_id = 24;
UPDATE course_materials SET title = 'Automotive electronics casebook' WHERE material_id = 25;
UPDATE course_materials SET title = 'CAD and diagnostics clinic' WHERE material_id = 26;
UPDATE course_materials SET title = 'Vehicle systems reference' WHERE material_id = 27;
UPDATE course_materials SET title = 'Automotive design revision clinic' WHERE material_id = 28;
