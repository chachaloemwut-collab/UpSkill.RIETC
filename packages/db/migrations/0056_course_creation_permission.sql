-- 0056_course_creation_permission.sql — additive; works with the app version running now
-- (new NOT NULL column has DEFAULT FALSE so older writers stay compatible).
--
-- Course creation is restricted to administrators and instructors explicitly designated by an administrator
-- via users.can_create_courses = TRUE. Regular instructors without this flag can only manage/teach courses
-- assigned to them by an administrator.

ALTER TABLE users ADD COLUMN can_create_courses BOOLEAN NOT NULL DEFAULT FALSE;
