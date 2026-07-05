/**
 * NEP 2020 Sample Dataset for Multidisciplinary Education
 */

export const COURSE_TYPES = {
  MC: { name: 'Major Core', color: '#818cf8', desc: 'Core subject of the chosen discipline' },
  ME: { name: 'Minor Elective', color: '#fbbf24', desc: 'Elective subject from another discipline' },
  MDC: { name: 'Multidisciplinary', color: '#34d399', desc: 'Course from a completely different stream' },
  AEC: { name: 'Ability Enhancement', color: '#f87171', desc: 'Languages, Communication, etc.' },
  SEC: { name: 'Skill Enhancement', color: '#22d3ee', desc: 'Practical, hands-on skills courses' },
  VAC: { name: 'Value Added', color: '#e879f9', desc: 'Environmental, Ethics, Yoga, etc.' }
};

export const DEPARTMENTS = [
  { id: 'SCI', name: 'Department of Sciences' },
  { id: 'HUM', name: 'Department of Humanities & Arts' },
  { id: 'ENG', name: 'Department of Engineering & Technology' },
  { id: 'COM', name: 'Department of Business & Commerce' }
];

export const COURSES = [
  // Science - Physics Major
  { id: 'PHY-101', name: 'Classical Mechanics', code: 'PHY101', deptId: 'SCI', type: 'MC', credits: 4, duration: 1 },
  { id: 'PHY-102', name: 'Electromagnetism', code: 'PHY102', deptId: 'SCI', type: 'MC', credits: 4, duration: 1 },
  { id: 'PHY-103', name: 'Physics Laboratory I', code: 'PHY103', deptId: 'SCI', type: 'MC', credits: 2, duration: 2 }, // 2-period lab

  // Science - Computer Science Major
  { id: 'CS-101', name: 'Introduction to Programming', code: 'CS101', deptId: 'SCI', type: 'MC', credits: 4, duration: 1 },
  { id: 'CS-102', name: 'Data Structures & Algorithms', code: 'CS102', deptId: 'SCI', type: 'MC', credits: 4, duration: 1 },
  { id: 'CS-103', name: 'Computing Laboratory', code: 'CS103', deptId: 'SCI', type: 'MC', credits: 2, duration: 2 }, // 2-period lab

  // Humanities - Literature & Philosophy
  { id: 'LIT-101', name: 'Modern Indian Literature', code: 'LIT101', deptId: 'HUM', type: 'MC', credits: 4, duration: 1 },
  { id: 'PHI-101', name: 'Introduction to Ethics', code: 'PHI101', deptId: 'HUM', type: 'MC', credits: 4, duration: 1 },

  // Commerce - Business Administration
  { id: 'BUS-101', name: 'Principles of Management', code: 'BUS101', deptId: 'COM', type: 'MC', credits: 4, duration: 1 },
  { id: 'BUS-102', name: 'Financial Accounting', code: 'BUS102', deptId: 'COM', type: 'MC', credits: 4, duration: 1 },

  // Minor Electives (ME) - Can be opted by other depts
  { id: 'ME-PHY', name: 'Fundamentals of Astronomy', code: 'ME-PHY10', deptId: 'SCI', type: 'ME', credits: 3, duration: 1 },
  { id: 'ME-CS', name: 'Web Design Basics', code: 'ME-CS10', deptId: 'SCI', type: 'ME', credits: 3, duration: 1 },
  { id: 'ME-HUM', name: 'Creative Writing', code: 'ME-HUM10', deptId: 'HUM', type: 'ME', credits: 3, duration: 1 },
  { id: 'ME-COM', name: 'Personal Finance & Investing', code: 'ME-COM10', deptId: 'COM', type: 'ME', credits: 3, duration: 1 },

  // Multidisciplinary Courses (MDC) - Broad exposure
  { id: 'MDC-01', name: 'Science & Society', code: 'MDC01', deptId: 'SCI', type: 'MDC', credits: 3, duration: 1 },
  { id: 'MDC-02', name: 'Understanding Cinema', code: 'MDC02', deptId: 'HUM', type: 'MDC', credits: 3, duration: 1 },
  { id: 'MDC-03', name: 'E-Commerce Technology', code: 'MDC03', deptId: 'COM', type: 'MDC', credits: 3, duration: 1 },

  // Ability Enhancement Courses (AEC)
  { id: 'AEC-01', name: 'Professional English Communication', code: 'AEC01', deptId: 'HUM', type: 'AEC', credits: 2, duration: 1 },
  { id: 'AEC-02', name: 'Hindi Language & Script', code: 'AEC02', deptId: 'HUM', type: 'AEC', credits: 2, duration: 1 },

  // Skill Enhancement Courses (SEC)
  { id: 'SEC-01', name: 'Python Programming (Applied)', code: 'SEC01', deptId: 'SCI', type: 'SEC', credits: 2, duration: 2 }, // 2-period lab/workshop
  { id: 'SEC-02', name: 'Digital Marketing Studio', code: 'SEC02', deptId: 'COM', type: 'SEC', credits: 2, duration: 1 },
  { id: 'SEC-03', name: 'Graphic Designing Tools', code: 'SEC03', deptId: 'ENG', type: 'SEC', credits: 2, duration: 2 },

  // Value Added Courses (VAC)
  { id: 'VAC-01', name: 'Environmental Science & Sustainability', code: 'VAC01', deptId: 'SCI', type: 'VAC', credits: 2, duration: 1 },
  { id: 'VAC-02', name: 'Yoga & Holistic Wellness', code: 'VAC02', deptId: 'HUM', type: 'VAC', credits: 2, duration: 1 },
  { id: 'VAC-03', name: 'Indian Constitution & Rights', code: 'VAC03', deptId: 'HUM', type: 'VAC', credits: 2, duration: 1 }
];

export const TEACHERS = [
  // Science Faculty
  { id: 'T-SCI-01', name: 'Dr. Alok Sharma', deptId: 'SCI', email: 'alok.sharma@edu.in', maxHours: 16, preferredSlots: [] },
  { id: 'T-SCI-02', name: 'Dr. Priya Nair', deptId: 'SCI', email: 'priya.nair@edu.in', maxHours: 16, preferredSlots: [] },
  { id: 'T-SCI-03', name: 'Prof. Vikram Sen', deptId: 'SCI', email: 'vikram.sen@edu.in', maxHours: 12, preferredSlots: [] },
  { id: 'T-SCI-04', name: 'Dr. Sarah Joseph', deptId: 'SCI', email: 'sarah.j@edu.in', maxHours: 14, preferredSlots: [] },

  // Humanities Faculty
  { id: 'T-HUM-01', name: 'Dr. Arundhati Roy', deptId: 'HUM', email: 'arundhati.r@edu.in', maxHours: 12, preferredSlots: [] },
  { id: 'T-HUM-02', name: 'Dr. Ramachandra Guha', deptId: 'HUM', email: 'ram.guha@edu.in', maxHours: 14, preferredSlots: [] },
  { id: 'T-HUM-03', name: 'Prof. Meera Sen', deptId: 'HUM', email: 'meera.s@edu.in', maxHours: 12, preferredSlots: [] },

  // Commerce Faculty
  { id: 'T-COM-01', name: 'Dr. Raghuram Rajan', deptId: 'COM', email: 'r.rajan@edu.in', maxHours: 16, preferredSlots: [] },
  { id: 'T-COM-02', name: 'Prof. Gita Gopinath', deptId: 'COM', email: 'gita.g@edu.in', maxHours: 16, preferredSlots: [] },

  // Engineering / Tech Faculty
  { id: 'T-ENG-01', name: 'Dr. Nandan Nilekani', deptId: 'ENG', email: 'nandan.n@edu.in', maxHours: 12, preferredSlots: [] }
];

// Mapping who can teach which course
export const TEACHER_SPECIALIZATIONS = {
  'T-SCI-01': ['PHY-101', 'PHY-102', 'ME-PHY', 'MDC-01'],
  'T-SCI-02': ['PHY-102', 'PHY-103', 'ME-PHY', 'VAC-01'],
  'T-SCI-03': ['CS-101', 'CS-102', 'ME-CS', 'SEC-01'],
  'T-SCI-04': ['CS-102', 'CS-103', 'ME-CS', 'SEC-01'],
  
  'T-HUM-01': ['LIT-101', 'ME-HUM', 'MDC-02', 'AEC-01'],
  'T-HUM-02': ['PHI-101', 'MDC-02', 'VAC-03', 'AEC-02'],
  'T-HUM-03': ['AEC-01', 'AEC-02', 'VAC-02', 'ME-HUM'],

  'T-COM-01': ['BUS-101', 'BUS-102', 'ME-COM', 'MDC-03'],
  'T-COM-02': ['BUS-102', 'ME-COM', 'MDC-03', 'SEC-02'],

  'T-ENG-01': ['CS-101', 'SEC-03', 'ME-CS']
};

export const ROOMS = [
  { id: 'R-LH1', name: 'Lecture Hall 101', capacity: 60, type: 'theory' },
  { id: 'R-LH2', name: 'Lecture Hall 102', capacity: 60, type: 'theory' },
  { id: 'R-LH3', name: 'Lecture Hall 201', capacity: 40, type: 'theory' },
  { id: 'R-LH4', name: 'Lecture Hall 202', capacity: 40, type: 'theory' },
  { id: 'R-PLAB', name: 'Physics Laboratory', capacity: 30, type: 'lab' },
  { id: 'R-CLAB1', name: 'Computer Laboratory 1', capacity: 35, type: 'lab' },
  { id: 'R-CLAB2', name: 'Computer Laboratory 2', capacity: 35, type: 'lab' },
  { id: 'R-AUD', name: 'Seminar Hall & Auditorium', capacity: 120, type: 'seminar' }
];

export const STUDENT_GROUPS = [
  {
    id: 'G-PHY-01',
    name: 'B.Sc. (Hons) Physics - Sem I',
    deptId: 'SCI',
    size: 25,
    courses: ['PHY-101', 'PHY-102', 'PHY-103', 'ME-CS', 'MDC-02', 'AEC-01', 'SEC-02', 'VAC-01']
  },
  {
    id: 'G-CS-01',
    name: 'B.Sc. (Hons) Computer Science - Sem I',
    deptId: 'SCI',
    size: 30,
    courses: ['CS-101', 'CS-102', 'CS-103', 'ME-PHY', 'MDC-02', 'AEC-01', 'SEC-01', 'VAC-01']
  },
  {
    id: 'G-LIT-01',
    name: 'B.A. (Hons) English Literature - Sem I',
    deptId: 'HUM',
    size: 20,
    courses: ['LIT-101', 'PHI-101', 'ME-COM', 'MDC-01', 'AEC-02', 'SEC-03', 'VAC-02']
  },
  {
    id: 'G-COM-01',
    name: 'B.Com. (Hons) - Sem I',
    deptId: 'COM',
    size: 35,
    courses: ['BUS-101', 'BUS-102', 'ME-HUM', 'MDC-01', 'AEC-01', 'SEC-02', 'VAC-03']
  }
];

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

export const SLOTS = [
  { id: 1, time: '09:00 AM - 10:00 AM', label: 'Period 1' },
  { id: 2, time: '10:00 AM - 11:00 AM', label: 'Period 2' },
  { id: 3, time: '11:00 AM - 12:00 PM', label: 'Period 3' },
  { id: 4, time: '12:00 PM - 01:00 PM', label: 'Period 4' },
  // Lunch Break is implicit from 01:00 PM - 02:00 PM
  { id: 5, time: '02:00 PM - 03:00 PM', label: 'Period 5' },
  { id: 6, time: '03:00 PM - 04:00 PM', label: 'Period 6' }
];

// NEP parallel session slots structure
export const NEP_PREFERRED_BLOCKS = {
  'ME': { day: 1, periods: [5, 6] },
  'MDC': { day: 2, periods: [5, 6] },
  'AEC': { day: 3, periods: [5, 6] },
  'VAC': { day: 4, periods: [5, 6] },
  'SEC': { day: 5, periods: [5, 6] }
};
