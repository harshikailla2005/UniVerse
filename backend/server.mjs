import http from 'node:http'
import mysql from 'mysql2/promise'
import { OAuth2Client } from 'google-auth-library'

const port = Number(process.env.API_PORT || 3001)
const googleClientId = process.env.GOOGLE_CLIENT_ID || ''
const googleClient = new OAuth2Client(googleClientId)
const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'campus_db',
  // Required by MySQL 8 caching_sha2_password for this local development setup.
  allowPublicKeyRetrieval: true,
  waitForConnections: true,
  connectionLimit: 10,
})

const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': 'http://localhost:5173', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS' }
const send = (res, status, body) => { res.writeHead(status, headers); res.end(JSON.stringify(body)) }
const readBody = (req) => new Promise((resolve, reject) => { let body = ''; req.on('data', chunk => { body += chunk }); req.on('end', () => { try { resolve(JSON.parse(body || '{}')) } catch { reject(new Error('Invalid JSON')) } }) })
const userQuery = (role) => role === 'teacher' ? `SELECT i.instructor_id AS id, i.first_name, i.last_name, i.email, i.employee_code AS code, i.title, d.name AS department FROM instructors i JOIN departments d ON d.department_id = i.department_id WHERE LOWER(i.email) = LOWER(?) LIMIT 1` : role === 'admin' ? `SELECT a.admin_id AS id, a.first_name, a.last_name, a.email, 'ADMIN' AS code, 'Administration' AS department FROM admins a WHERE LOWER(a.email) = LOWER(?) AND a.status='active' LIMIT 1` : `SELECT s.student_id AS id, s.first_name, s.last_name, s.email, s.student_number AS code, s.status, d.name AS department FROM students s JOIN departments d ON d.department_id = s.department_id WHERE LOWER(s.email) = LOWER(?) LIMIT 1`
const publicUser = (user, role) => ({ ...user, name: `${user.first_name} ${user.last_name}`, role })

async function verifyGoogleCredential(credential) {
  if (!googleClientId) throw Object.assign(new Error('Google Login is not configured.'), { status: 503 })
  const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: googleClientId })
  const payload = ticket.getPayload()
  if (!payload?.email || payload.email_verified !== true) throw Object.assign(new Error('Google did not provide a verified email address.'), { status: 401 })
  return payload
}

async function createStudentFromGoogle({ credential, firstName, lastName, department, enrollmentYear }) {
  const payload = await verifyGoogleCredential(credential)
  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()
    const [existing] = await connection.query('SELECT student_id FROM students WHERE LOWER(email)=LOWER(?) LIMIT 1', [payload.email])
    if (existing.length) throw Object.assign(new Error('A student account already exists for this Google email. Please log in again.'), { status: 409 })
    const [departments] = await connection.query('SELECT department_id, name FROM departments WHERE LOWER(name)=LOWER(?) LIMIT 1', [department])
    if (!departments.length) throw Object.assign(new Error('Please choose a valid study branch.'), { status: 400 })
    const safeYear = Number(enrollmentYear)
    if (!Number.isInteger(safeYear) || safeYear < 2000 || safeYear > 2100) throw Object.assign(new Error('Please enter a valid enrollment year.'), { status: 400 })
    const cleanFirst = String(firstName || payload.given_name || '').trim()
    const cleanLast = String(lastName || payload.family_name || '').trim()
    if (!cleanFirst || !cleanLast) throw Object.assign(new Error('First and last name are required.'), { status: 400 })
    const studentNumber = `UNI${safeYear}${Date.now().toString().slice(-9)}`
    const [studentResult] = await connection.execute('INSERT INTO students (department_id, student_number, first_name, last_name, email, enrollment_year, status) VALUES (?, ?, ?, ?, ?, ?, \'active\')', [departments[0].department_id, studentNumber, cleanFirst, cleanLast, payload.email, safeYear])
    const studentId = studentResult.insertId
    const [sections] = await connection.query('SELECT cs.section_id FROM course_sections cs JOIN courses c ON c.course_id=cs.course_id WHERE c.department_id=? ORDER BY c.course_id LIMIT 2', [departments[0].department_id])
    if (!sections.length) throw Object.assign(new Error('No course sections are configured for this branch yet.'), { status: 409 })
    const dates = ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07', '2026-12-11']
    for (const [sectionIndex, section] of sections.entries()) {
      const gradePoints = Number((2.65 + ((studentId + sectionIndex * 17) % 120) / 100).toFixed(2))
      const [enrollmentResult] = await connection.execute('INSERT INTO enrollments (student_id, section_id, status, grade_points) VALUES (?, ?, \'enrolled\', ?)', [studentId, section.section_id, gradePoints])
      const enrollmentId = enrollmentResult.insertId
      for (const [dateIndex, sessionDate] of dates.entries()) {
        const status = ((studentId + sectionIndex + dateIndex * 3) % 11 === 0) ? 'absent' : ((studentId + dateIndex) % 7 === 0 ? 'late' : 'present')
        await connection.execute('INSERT INTO attendance (enrollment_id, session_date, status) VALUES (?, ?, ?)', [enrollmentId, sessionDate, status])
      }
      const [exams] = await connection.query('SELECT exam_id FROM examinations WHERE section_id=? ORDER BY exam_date', [section.section_id])
      for (const [examIndex, exam] of exams.entries()) {
        const score = Math.min(100, 62 + ((studentId * 7 + exam.exam_id * 5 + examIndex) % 31))
        await connection.execute('INSERT INTO exam_results (exam_id, enrollment_id, score_obtained, remarks) VALUES (?, ?, ?, ?)', [exam.exam_id, enrollmentId, score, score >= 80 ? 'Strong start' : 'Keep building consistency'])
      }
    }
    await connection.commit()
    const [users] = await connection.query(userQuery('student'), [payload.email])
    return publicUser(users[0], 'student')
  } catch (error) { await connection.rollback(); throw error } finally { connection.release() }
}

async function route(req, res) {
  if (req.method === 'OPTIONS') return send(res, 204, {})
  try {
    const url = new URL(req.url, `http://${req.headers.host}`)
    if (req.method === 'GET' && url.pathname === '/api/health') { await pool.query('SELECT 1'); return send(res, 200, { ok: true, database: process.env.DB_NAME || 'campus_db' }) }
    if (req.method === 'POST' && url.pathname === '/api/auth/login') {
      const { role, email } = await readBody(req)
      if (!['student', 'teacher', 'admin'].includes(role) || !email) return send(res, 400, { message: 'Role and email are required.' })
      const [rows] = await pool.query(userQuery(role), [email])
      if (!rows.length) return send(res, 401, { message: `No ${role} account was found for that email.` })
      const user = rows[0]
      return send(res, 200, { user: publicUser(user, role) })
    }
    if (req.method === 'POST' && url.pathname === '/api/auth/google') {
      const { role, credential } = await readBody(req)
      if (!['student', 'teacher'].includes(role) || !credential) return send(res, 400, { message: 'Role and Google credential are required.' })
      if (!googleClientId) return send(res, 503, { message: 'Google Login is not configured. Add GOOGLE_CLIENT_ID and VITE_GOOGLE_CLIENT_ID to .env, then restart the app.' })
      const payload = await verifyGoogleCredential(credential)
      const [rows] = await pool.query(userQuery(role), [payload.email])
      if (!rows.length && role === 'student') return send(res, 200, { needsProfile: true, profile: { email: payload.email, firstName: payload.given_name || '', lastName: payload.family_name || '' } })
      if (!rows.length) return send(res, 401, { message: `No ${role} account was found for ${payload.email}.` })
      const user = rows[0]
      return send(res, 200, { user: publicUser(user, role) })
    }
    if (req.method === 'POST' && url.pathname === '/api/auth/google/register') {
      const body = await readBody(req)
      if (!body.credential || !body.department || !body.enrollmentYear) return send(res, 400, { message: 'Google credential, branch, and enrollment year are required.' })
      const user = await createStudentFromGoogle(body)
      return send(res, 201, { user })
    }
    if (req.method === 'POST' && url.pathname === '/api/admin/students') {
      const { firstName, lastName, email, department, enrollmentYear } = await readBody(req)
      if (!firstName || !lastName || !email || !department || !enrollmentYear) return send(res, 400, { message: 'Student name, email, branch, and enrollment year are required.' })
      const [departments] = await pool.query('SELECT department_id FROM departments WHERE LOWER(name)=LOWER(?) LIMIT 1', [department])
      if (!departments.length) return send(res, 400, { message: 'Invalid branch.' })
      const number = `UNI${enrollmentYear}${Date.now().toString().slice(-7)}`
      const [created] = await pool.query('INSERT INTO students (department_id, student_number, first_name, last_name, email, enrollment_year, status) VALUES (?, ?, ?, ?, ?, ?, \'active\')', [departments[0].department_id, number, firstName, lastName, email, Number(enrollmentYear)])
      const [sections] = await pool.query('SELECT section_id FROM course_sections cs JOIN courses c ON c.course_id=cs.course_id WHERE c.department_id=? ORDER BY c.course_id LIMIT 2', [departments[0].department_id])
      for (const section of sections) await pool.query("INSERT INTO enrollments (student_id, section_id, status, grade_points) VALUES (?, ?, 'enrolled', ?)", [created.insertId, section.section_id, 3.0])
      return send(res, 201, { user: { id: created.insertId, name: `${firstName} ${lastName}`, email, department, code: number, role: 'student' } })
    }
    if (req.method === 'POST' && url.pathname === '/api/admin/teachers') {
      const { firstName, lastName, email, department, title } = await readBody(req)
      if (!firstName || !lastName || !email || !department) return send(res, 400, { message: 'Teacher name, email, and branch are required.' })
      const [departments] = await pool.query('SELECT department_id FROM departments WHERE LOWER(name)=LOWER(?) LIMIT 1', [department])
      if (!departments.length) return send(res, 400, { message: 'Invalid branch.' })
      const code = `FAC${Date.now().toString().slice(-8)}`
      const [created] = await pool.query('INSERT INTO instructors (department_id, employee_code, first_name, last_name, email, title, hire_date) VALUES (?, ?, ?, ?, ?, ?, CURDATE())', [departments[0].department_id, code, firstName, lastName, email, title || 'Professor'])
      return send(res, 201, { user: { id: created.insertId, name: `${firstName} ${lastName}`, email, department, code, role: 'teacher' } })
    }
    if (req.method === 'POST' && url.pathname === '/api/admin/courses') {
      const { courseCode, title, credits, department, instructorId, room, scheduleText } = await readBody(req)
      if (!courseCode || !title || !department) return send(res, 400, { message: 'Course code, title, and branch are required.' })
      const [departments] = await pool.query('SELECT department_id FROM departments WHERE LOWER(name)=LOWER(?) LIMIT 1', [department])
      if (!departments.length) return send(res, 400, { message: 'Invalid branch.' })
      const [course] = await pool.query('INSERT INTO courses (department_id, course_code, title, credits) VALUES (?, ?, ?, ?)', [departments[0].department_id, courseCode, title, Number(credits) || 5])
      await pool.query('INSERT INTO course_sections (course_id, instructor_id, term, room, schedule_text, capacity) VALUES (?, ?, ?, ?, ?, ?)', [course.insertId, instructorId || null, '2026-27', room || null, scheduleText || null, 30])
      return send(res, 201, { ok: true, course_id: course.insertId })
    }
    if (req.method === 'GET' && url.pathname === '/api/dashboard') {
      const role = url.searchParams.get('role'); const id = Number(url.searchParams.get('id'))
      if (role === 'student') {
        const [courses] = await pool.query(`SELECT e.enrollment_id, c.course_code AS code, c.title, c.credits, cs.term, cs.room, cs.schedule_text, i.first_name, i.last_name, e.status, e.grade_points FROM enrollments e JOIN course_sections cs ON cs.section_id=e.section_id JOIN courses c ON c.course_id=cs.course_id LEFT JOIN instructors i ON i.instructor_id=cs.instructor_id WHERE e.student_id=? ORDER BY c.course_code`, [id])
        const [materials] = await pool.query(`SELECT cm.material_id, c.course_code AS code, c.title AS course_title, cm.title, cm.material_type, cm.description, cm.resource_url, cm.duration_minutes, cm.published_at FROM course_materials cm JOIN courses c ON c.course_id=cm.course_id WHERE EXISTS (SELECT 1 FROM enrollments e JOIN course_sections cs ON cs.section_id=e.section_id WHERE e.student_id=? AND cs.course_id=cm.course_id AND e.status <> 'dropped') ORDER BY c.course_code, cm.material_id`, [id])
        const [attendance] = await pool.query(`SELECT c.course_code AS code, a.session_date, a.status, a.remarks FROM attendance a JOIN enrollments e ON e.enrollment_id=a.enrollment_id JOIN course_sections cs ON cs.section_id=e.section_id JOIN courses c ON c.course_id=cs.course_id WHERE e.student_id=? ORDER BY a.session_date DESC`, [id])
        const [exams] = await pool.query(`SELECT c.course_code AS code, ex.title, ex.exam_type, ex.exam_date, ex.max_score, ex.weight_percent, er.score_obtained, er.remarks FROM examinations ex JOIN course_sections cs ON cs.section_id=ex.section_id JOIN courses c ON c.course_id=cs.course_id LEFT JOIN exam_results er ON er.exam_id=ex.exam_id AND er.enrollment_id IN (SELECT enrollment_id FROM enrollments WHERE student_id=?) WHERE EXISTS (SELECT 1 FROM enrollments WHERE student_id=? AND section_id=ex.section_id) ORDER BY ex.exam_date`, [id, id])
        const [fees] = await pool.query(`SELECT fi.invoice_id, fi.term, fi.fee_type, fi.amount_due, fi.due_date, fi.status, COALESCE(SUM(fp.amount_paid),0) AS amount_paid FROM fee_invoices fi LEFT JOIN fee_payments fp ON fp.invoice_id=fi.invoice_id WHERE fi.student_id=? GROUP BY fi.invoice_id ORDER BY fi.due_date DESC`, [id])
        const [faculty] = await pool.query(`SELECT i.instructor_id AS id, CONCAT(i.first_name,' ',i.last_name) AS name, i.title, i.email, d.name AS department, GROUP_CONCAT(DISTINCT c.title ORDER BY c.title SEPARATOR ' · ') AS subjects FROM instructors i JOIN departments d ON d.department_id=i.department_id LEFT JOIN course_sections cs ON cs.instructor_id=i.instructor_id LEFT JOIN courses c ON c.course_id=cs.course_id WHERE i.department_id=(SELECT department_id FROM students WHERE student_id=?) GROUP BY i.instructor_id ORDER BY i.last_name`, [id])
        const [assignments] = await pool.query(`SELECT a.assignment_id, a.title, a.description, a.due_date, a.max_score, c.course_code AS code, c.title AS course_title, s.submission_id, s.status AS submission_status, s.score, s.submitted_at, f.feedback, f.sent_to_email FROM assignments a JOIN course_sections cs ON cs.section_id=a.section_id JOIN courses c ON c.course_id=cs.course_id JOIN enrollments e ON e.section_id=cs.section_id AND e.student_id=? AND e.status <> 'dropped' LEFT JOIN assignment_submissions s ON s.assignment_id=a.assignment_id AND s.student_id=e.student_id LEFT JOIN assignment_feedback f ON f.feedback_id=(SELECT MAX(f2.feedback_id) FROM assignment_feedback f2 WHERE f2.submission_id=s.submission_id) ORDER BY a.due_date, c.course_code`, [id])
        const [appointments] = await pool.query(`SELECT ap.appointment_id, ap.requested_date, ap.time_slot, ap.reason, ap.status, ap.instructor_id, CONCAT(i.first_name,' ',i.last_name) AS instructor_name FROM appointments ap JOIN instructors i ON i.instructor_id=ap.instructor_id WHERE ap.student_id=? ORDER BY ap.requested_date DESC`, [id])
        const [statsRows] = await pool.query(`SELECT ROUND(COALESCE(AVG(e.grade_points), 0), 2) AS gpa, COALESCE(SUM(CASE WHEN e.status='completed' THEN c.credits ELSE 0 END), 0) AS credits_earned, COALESCE(SUM(c.credits), 0) AS credits_attempted, ROUND(COALESCE(100 * SUM(CASE WHEN a.status IN ('present','late','excused') THEN 1 ELSE 0 END) / NULLIF(COUNT(a.attendance_id), 0), 0), 1) AS attendance_rate FROM enrollments e JOIN course_sections cs ON cs.section_id=e.section_id JOIN courses c ON c.course_id=cs.course_id LEFT JOIN attendance a ON a.enrollment_id=e.enrollment_id WHERE e.student_id=?`, [id])
        const [correctedStatsRows] = await pool.query(`SELECT (SELECT ROUND(COALESCE(AVG(grade_points), 0), 2) FROM enrollments WHERE student_id=?) AS gpa, (SELECT COALESCE(SUM(CASE WHEN e.status='completed' THEN c.credits ELSE 0 END), 0) FROM enrollments e JOIN course_sections cs ON cs.section_id=e.section_id JOIN courses c ON c.course_id=cs.course_id WHERE e.student_id=?) AS credits_earned, (SELECT COALESCE(SUM(CASE WHEN e.status <> 'dropped' THEN c.credits ELSE 0 END), 0) FROM enrollments e JOIN course_sections cs ON cs.section_id=e.section_id JOIN courses c ON c.course_id=cs.course_id WHERE e.student_id=?) AS credits_attempted, (SELECT ROUND(COALESCE(100 * SUM(CASE WHEN a.status IN ('present','late','excused') THEN 1 ELSE 0 END) / NULLIF(COUNT(a.attendance_id), 0), 0), 1) FROM attendance a JOIN enrollments e ON e.enrollment_id=a.enrollment_id WHERE e.student_id=?) AS attendance_rate`, [id, id, id, id])
        return send(res, 200, { courses, materials, attendance, exams, fees, faculty, assignments, appointments, stats: correctedStatsRows[0] })
      }
      const [courses] = await pool.query(`SELECT cs.section_id, c.course_code AS code, c.title, c.credits, cs.term, cs.room, cs.schedule_text, cs.capacity, COUNT(DISTINCT e.enrollment_id) AS enrolled, LEAST(100, 40 + COUNT(DISTINCT cm.material_id) * 15 + COUNT(DISTINCT ex.exam_id) * 10) AS syllabus_completion FROM course_sections cs JOIN courses c ON c.course_id=cs.course_id LEFT JOIN enrollments e ON e.section_id=cs.section_id AND e.status='enrolled' LEFT JOIN course_materials cm ON cm.course_id=c.course_id LEFT JOIN examinations ex ON ex.section_id=cs.section_id WHERE c.department_id=(SELECT department_id FROM instructors WHERE instructor_id=?) GROUP BY cs.section_id ORDER BY c.course_code`, [id])
      const [faculty] = await pool.query(`SELECT i.instructor_id AS id, CONCAT(i.first_name,' ',i.last_name) AS name, i.title, i.email, d.name AS department, GROUP_CONCAT(DISTINCT c.title ORDER BY c.title SEPARATOR ' · ') AS subjects FROM instructors i JOIN departments d ON d.department_id=i.department_id LEFT JOIN course_sections cs ON cs.instructor_id=i.instructor_id LEFT JOIN courses c ON c.course_id=cs.course_id WHERE i.instructor_id=? GROUP BY i.instructor_id`, [id])
      const [materials] = await pool.query(`SELECT cm.material_id, c.course_code AS code, c.title AS course_title, cm.title, cm.material_type, cm.description, cm.resource_url, cm.duration_minutes, cm.published_at FROM course_materials cm JOIN courses c ON c.course_id=cm.course_id WHERE c.department_id=(SELECT department_id FROM instructors WHERE instructor_id=?) ORDER BY c.course_code, cm.material_id`, [id])
      const [exams] = await pool.query(`SELECT ex.exam_id, c.course_code AS code, c.title, ex.title AS exam_title, ex.exam_type, ex.exam_date, ex.max_score, ex.weight_percent, COUNT(er.result_id) AS graded FROM examinations ex JOIN course_sections cs ON cs.section_id=ex.section_id JOIN courses c ON c.course_id=cs.course_id LEFT JOIN exam_results er ON er.exam_id=ex.exam_id WHERE c.department_id=(SELECT department_id FROM instructors WHERE instructor_id=?) GROUP BY ex.exam_id ORDER BY ex.exam_date`, [id])
      const [assignment_reviews] = await pool.query(`SELECT s.submission_id, a.assignment_id, a.title, a.due_date, a.max_score, c.course_code AS code, c.title AS course_title, st.student_id, CONCAT(st.first_name,' ',st.last_name) AS student_name, st.email AS student_email, s.status, s.score, s.submitted_at, f.feedback, f.sent_to_email FROM assignment_submissions s JOIN assignments a ON a.assignment_id=s.assignment_id JOIN course_sections cs ON cs.section_id=a.section_id JOIN courses c ON c.course_id=cs.course_id JOIN students st ON st.student_id=s.student_id LEFT JOIN assignment_feedback f ON f.feedback_id=(SELECT MAX(f2.feedback_id) FROM assignment_feedback f2 WHERE f2.submission_id=s.submission_id) WHERE c.department_id=(SELECT department_id FROM instructors WHERE instructor_id=?) ORDER BY a.due_date, st.last_name`, [id])
      const [roster] = await pool.query(`SELECT e.enrollment_id, cs.section_id, c.course_code AS code, c.title AS course_title, st.student_id, CONCAT(st.first_name,' ',st.last_name) AS student_name, st.email, COALESCE((SELECT a.status FROM attendance a WHERE a.enrollment_id=e.enrollment_id ORDER BY a.session_date DESC LIMIT 1), 'not marked') AS last_attendance FROM enrollments e JOIN course_sections cs ON cs.section_id=e.section_id JOIN courses c ON c.course_id=cs.course_id JOIN students st ON st.student_id=e.student_id WHERE c.department_id=(SELECT department_id FROM instructors WHERE instructor_id=?) AND e.status <> 'dropped' ORDER BY c.course_code, st.last_name`, [id])
      const [appointments] = await pool.query(`SELECT ap.appointment_id, ap.requested_date, ap.time_slot, ap.reason, ap.status, st.student_id, CONCAT(st.first_name,' ',st.last_name) AS student_name, st.email, (SELECT GROUP_CONCAT(DISTINCT c2.course_code ORDER BY c2.course_code SEPARATOR ', ') FROM course_sections cs2 JOIN courses c2 ON c2.course_id=cs2.course_id WHERE cs2.instructor_id=ap.instructor_id) AS course_code FROM appointments ap JOIN students st ON st.student_id=ap.student_id WHERE ap.instructor_id=? ORDER BY ap.requested_date, ap.time_slot`, [id])
      return send(res, 200, { courses, materials, exams, assignment_reviews, roster, appointments, faculty })
    }
    if (req.method === 'POST' && url.pathname === '/api/teacher/assignment-feedback') {
      const { instructorId, submissionId, feedback, score } = await readBody(req)
      if (!instructorId || !submissionId || !String(feedback || '').trim()) return send(res, 400, { message: 'Instructor, submission, and feedback are required.' })
      const [owned] = await pool.query(`SELECT s.submission_id, st.email, a.section_id FROM assignment_submissions s JOIN assignments a ON a.assignment_id=s.assignment_id JOIN course_sections cs ON cs.section_id=a.section_id JOIN courses c ON c.course_id=cs.course_id JOIN instructors i ON i.instructor_id=? JOIN students st ON st.student_id=s.student_id WHERE s.submission_id=? AND c.department_id=i.department_id LIMIT 1`, [instructorId, submissionId])
      if (!owned.length) return send(res, 403, { message: 'You can only review assignments from your own sections.' })
      const normalizedScore = score === '' || score == null ? null : Number(score)
      await pool.query('INSERT INTO assignment_feedback (submission_id, instructor_id, feedback, score, sent_to_email) VALUES (?, ?, ?, ?, ?)', [submissionId, instructorId, String(feedback).trim(), normalizedScore, owned[0].email])
      await pool.query("UPDATE assignment_submissions SET status='graded', score=COALESCE(?, score) WHERE submission_id=?", [normalizedScore, submissionId])
      return send(res, 201, { ok: true, sent_to_email: owned[0].email })
    }
    if (req.method === 'POST' && url.pathname === '/api/teacher/assignments') {
      const { instructorId, sectionId, title, description, dueDate, maxScore } = await readBody(req)
      if (!instructorId || !sectionId || !String(title || '').trim() || !dueDate) return send(res, 400, { message: 'Instructor, course section, title, and due date are required.' })
      const [owned] = await pool.query('SELECT cs.section_id FROM course_sections cs JOIN courses c ON c.course_id=cs.course_id JOIN instructors i ON i.instructor_id=? WHERE cs.section_id=? AND c.department_id=i.department_id LIMIT 1', [instructorId, sectionId])
      if (!owned.length) return send(res, 403, { message: 'You can only assign work in your own sections.' })
      const [created] = await pool.query('INSERT INTO assignments (section_id, title, description, due_date, max_score) VALUES (?, ?, ?, ?, ?)', [sectionId, String(title).trim(), description || null, dueDate, Number(maxScore) || 100])
      await pool.query("INSERT IGNORE INTO assignment_submissions (assignment_id, student_id) SELECT ?, student_id FROM enrollments WHERE section_id=? AND status <> 'dropped'", [created.insertId, sectionId])
      return send(res, 201, { ok: true, assignment_id: created.insertId })
    }
    if (req.method === 'POST' && url.pathname === '/api/teacher/attendance') {
      const { instructorId, enrollmentId, sessionDate, status, remarks } = await readBody(req)
      if (!instructorId || !enrollmentId || !sessionDate || !['present', 'absent', 'late', 'excused'].includes(status)) return send(res, 400, { message: 'Instructor, student enrollment, date, and valid status are required.' })
      const [owned] = await pool.query(`SELECT e.enrollment_id FROM enrollments e JOIN course_sections cs ON cs.section_id=e.section_id JOIN courses c ON c.course_id=cs.course_id JOIN instructors i ON i.instructor_id=? WHERE e.enrollment_id=? AND c.department_id=i.department_id LIMIT 1`, [instructorId, enrollmentId])
      if (!owned.length) return send(res, 403, { message: 'You can only mark attendance for your own sections.' })
      await pool.query('INSERT INTO attendance (enrollment_id, session_date, status, remarks) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE status=VALUES(status), remarks=VALUES(remarks)', [enrollmentId, sessionDate, status, remarks || null])
      return send(res, 201, { ok: true })
    }
    if (req.method === 'POST' && url.pathname === '/api/teacher/schedule') {
      const { instructorId, sectionId, scheduleText, room } = await readBody(req)
      if (!instructorId || !sectionId || !scheduleText) return send(res, 400, { message: 'Instructor, section, and schedule are required.' })
      const [owned] = await pool.query('SELECT cs.section_id FROM course_sections cs JOIN courses c ON c.course_id=cs.course_id JOIN instructors i ON i.instructor_id=? WHERE cs.section_id=? AND c.department_id=i.department_id LIMIT 1', [instructorId, sectionId])
      if (!owned.length) return send(res, 403, { message: 'You can only edit schedules for your own sections.' })
      await pool.query('UPDATE course_sections SET schedule_text=?, room=COALESCE(?, room) WHERE section_id=?', [scheduleText, room || null, sectionId])
      return send(res, 200, { ok: true })
    }
    if (req.method === 'POST' && url.pathname === '/api/appointments') {
      const { studentId, instructorId, requestedDate, timeSlot, reason } = await readBody(req)
      if (!studentId || !instructorId || !requestedDate || !timeSlot) return send(res, 400, { message: 'Student, faculty member, date, and time slot are required.' })
      const [valid] = await pool.query(`SELECT i.instructor_id FROM instructors i JOIN students s ON s.department_id=i.department_id WHERE s.student_id=? AND i.instructor_id=? LIMIT 1`, [studentId, instructorId])
      if (!valid.length) return send(res, 403, { message: 'Appointments must be requested with faculty from your branch.' })
      await pool.query('INSERT INTO appointments (student_id, instructor_id, requested_date, time_slot, reason) VALUES (?, ?, ?, ?, ?)', [studentId, instructorId, requestedDate, timeSlot, reason || null])
      return send(res, 201, { ok: true })
    }
    if (req.method === 'GET' && url.pathname === '/api/appointments') {
      const department = url.searchParams.get('department')
      if (!department) return send(res, 400, { message: 'Department is required.' })
      const [appointments] = await pool.query(`SELECT ap.appointment_id, ap.requested_date, ap.time_slot, ap.reason, ap.status, CONCAT(st.first_name,' ',st.last_name) AS student_name, st.email, CONCAT(i.first_name,' ',i.last_name) AS instructor_name FROM appointments ap JOIN students st ON st.student_id=ap.student_id JOIN instructors i ON i.instructor_id=ap.instructor_id JOIN departments d ON d.department_id=i.department_id WHERE LOWER(d.name)=LOWER(?) ORDER BY ap.requested_date, ap.time_slot`, [department])
      return send(res, 200, { appointments })
    }
    send(res, 404, { message: 'Route not found.' })
  } catch (error) {
    console.error(error)
    const status = error.status || 500
    const code = error.code ? ` (${error.code})` : ''
    const message = error.status
      ? error.message
      : error.sqlMessage || `Database request failed${code}. Check the API logs and database configuration.`
    send(res, status, { message })
  }
}

http.createServer(route).listen(port, () => console.log(`UniVerse API listening on http://localhost:${port}`))
