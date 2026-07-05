/**
 * Core Application Controller for NEP 2020 AI Timetable System
 */

import { COURSES, TEACHERS, TEACHER_SPECIALIZATIONS, ROOMS, STUDENT_GROUPS, DAYS, SLOTS, COURSE_TYPES, DEPARTMENTS, NEP_PREFERRED_BLOCKS } from './sampleData.js';
import { TimetableSolver, generateSessions } from './solver.js';

class AppState {
  constructor() {
    this.activeTab = 'dashboard';
    
    // In-memory data editable by user
    this.courses = [...COURSES];
    this.teachers = [...TEACHERS];
    this.teacherSpecs = { ...TEACHER_SPECIALIZATIONS };
    this.rooms = [...ROOMS];
    this.studentGroups = [...STUDENT_GROUPS];
    
    this.days = [...DAYS];
    this.slots = [...SLOTS];
    
    // Solver state
    this.solver = null;
    this.bestGenes = null;      // Holds the current best timetable solution
    this.generation = 0;
    this.fitness = 0;
    this.clashes = [];
    this.warnings = [];
    this.history = [];
    this.isGenerating = false;
    
    // Grid viewing state
    this.filterType = 'group'; // 'group' | 'teacher' | 'room'
    this.filterValue = '';      // ID of selected group, teacher, or room
    
    // Manual editing / swap state
    this.selectedSessionForSwap = null; // ID of session clicked to initiate swap
    
    // Setup wizard tab state
    this.setupWizardTab = 'courses'; // 'courses' | 'teachers' | 'rooms' | 'groups'
  }
}

const state = new AppState();

// Initialize the application once the DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  initAppState();
  renderApp();
  setupNavigation();
});

function initAppState() {
  // Set default filter value to first student group
  if (state.studentGroups.length > 0) {
    state.filterValue = state.studentGroups[0].id;
  }
}

// Global router / tab changer
function setupNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      const targetTab = e.currentTarget.getAttribute('data-tab');
      if (targetTab) {
        state.activeTab = targetTab;
        
        // Update active class in sidebar
        navItems.forEach(n => n.classList.remove('active'));
        e.currentTarget.classList.add('active');
        
        renderActiveView();
      }
    });
  });
}

function renderApp() {
  renderActiveView();
}

function renderActiveView() {
  const container = document.getElementById('view-mount');
  if (!container) return;
  
  // Clear previous content
  container.innerHTML = '';
  
  // Render based on active tab
  switch (state.activeTab) {
    case 'dashboard':
      renderDashboard(container);
      break;
    case 'setup':
      renderSetupWizard(container);
      break;
    case 'solver':
      renderSolverPanel(container);
      break;
    case 'grid':
      renderTimetableGrid(container);
      break;
    case 'audit':
      renderNEPAudit(container);
      break;
    default:
      renderDashboard(container);
  }
}

/* ==========================================================================
   VIEW RENDERING: DASHBOARD
   ========================================================================== */
function renderDashboard(container) {
  container.className = 'view-container';
  
  // Calculate analytics metrics
  const sessionCount = state.solver ? state.solver.sessions.length : generateSessions(state.courses, state.teachers, state.teacherSpecs, state.studentGroups).length;
  const isGenerated = state.bestGenes !== null;
  const complianceScore = calculateNEPScore();
  
  let complianceClass = 'fail';
  if (complianceScore >= 80) complianceClass = 'pass';
  else if (complianceScore >= 50) complianceClass = 'warning';
  
  container.innerHTML = `
    <div class="stats-grid">
      <div class="glass-panel stat-card">
        <div class="stat-icon"><i class="fas fa-book-open"></i></div>
        <div class="stat-info">
          <h3>${state.courses.length}</h3>
          <p>Total Courses</p>
        </div>
      </div>
      <div class="glass-panel stat-card">
        <div class="stat-icon"><i class="fas fa-chalkboard-teacher"></i></div>
        <div class="stat-info">
          <h3>${state.teachers.length}</h3>
          <p>Faculty Members</p>
        </div>
      </div>
      <div class="glass-panel stat-card">
        <div class="stat-icon"><i class="fas fa-users"></i></div>
        <div class="stat-info">
          <h3>${state.studentGroups.length}</h3>
          <p>Student Groups</p>
        </div>
      </div>
      <div class="glass-panel stat-card">
        <div class="stat-icon"><i class="fas fa-clock"></i></div>
        <div class="stat-info">
          <h3>${sessionCount}</h3>
          <p>Weekly Class Sessions</p>
        </div>
      </div>
    </div>

    <div class="dashboard-layout">
      <div class="glass-panel">
        <h2 style="margin-bottom: 1.5rem;"><i class="fas fa-project-diagram" style="color: var(--primary); margin-right: 0.5rem;"></i> NEP 2020 Multidisciplinary Structure</h2>
        <p style="color: var(--text-muted); line-height: 1.6; margin-bottom: 1.5rem;">
          Under the National Education Policy (NEP) 2020, colleges must support high flexibility: allowing Science students to opt for Commerce minors (e.g. Personal Finance) or Arts electives (e.g. Creative Writing). Standard grid systems fail due to student-specific choice configurations. 
        </p>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1.5rem;">
          <div style="background: rgba(255,255,255,0.02); border: 1px solid var(--border-light); padding: 1rem; border-radius: var(--radius-md);">
            <h4 style="color: var(--primary); margin-bottom: 0.5rem;">Common Parallel Blocks</h4>
            <p style="font-size: 0.8rem; color: var(--text-muted); line-height: 1.4;">
              System locks designated time slots (e.g., Friday Periods 5-6) for Skill Enhancement Courses (SEC) to avoid overlapping with core courses.
            </p>
          </div>
          <div style="background: rgba(255,255,255,0.02); border: 1px solid var(--border-light); padding: 1rem; border-radius: var(--radius-md);">
            <h4 style="color: var(--secondary); margin-bottom: 0.5rem;">Genetic Search Engine</h4>
            <p style="font-size: 0.8rem; color: var(--text-muted); line-height: 1.4;">
              The client-side optimization algorithm tests hundreds of timetable combinations using selection, crossover, and mutation to reduce conflicts to 0.
            </p>
          </div>
        </div>
        <div style="display: flex; gap: 1rem;">
          <button id="dash-btn-setup" class="btn btn-secondary"><i class="fas fa-cog"></i> Adjust Constraints</button>
          <button id="dash-btn-solve" class="btn btn-primary"><i class="fas fa-brain"></i> Open AI Solver</button>
        </div>
      </div>
      
      <div class="glass-panel compliance-meter">
        <h3 style="margin-bottom: 1rem;">NEP Compliance</h3>
        <div class="meter-ring">
          <svg width="140" height="140">
            <defs>
              <linearGradient id="meterGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#6366f1" />
                <stop offset="100%" stop-color="#a855f7" />
              </linearGradient>
            </defs>
            <circle class="bg" cx="70" cy="70" r="60" />
            <circle class="progress" cx="70" cy="70" r="60" 
              stroke-dasharray="376.99" 
              stroke-dashoffset="${376.99 - (376.99 * complianceScore) / 100}" />
          </svg>
          <div class="meter-text">
            <span class="meter-val ${complianceClass}">${complianceScore}%</span>
            <span class="meter-lbl">RATING</span>
          </div>
        </div>
        <p style="font-size: 0.85rem; color: var(--text-muted); line-height: 1.5;">
          ${isGenerated 
            ? `Your active timetable has been validated. It registers <strong>${state.clashes.length} hard clashes</strong> and <strong>${state.warnings.length} soft Warnings</strong>.` 
            : 'No active timetable has been generated yet. Run the AI generator to measure alignment.'}
        </p>
      </div>
    </div>
  `;
  
  // Event handlers
  document.getElementById('dash-btn-setup').addEventListener('click', () => {
    state.activeTab = 'setup';
    updateActiveSidebarNav();
    renderActiveView();
  });
  
  document.getElementById('dash-btn-solve').addEventListener('click', () => {
    state.activeTab = 'solver';
    updateActiveSidebarNav();
    renderActiveView();
  });
}

function updateActiveSidebarNav() {
  document.querySelectorAll('.nav-item').forEach(item => {
    if (item.getAttribute('data-tab') === state.activeTab) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });
}

/* ==========================================================================
   VIEW RENDERING: SETUP WIZARD
   ========================================================================== */
function renderSetupWizard(container) {
  container.className = 'view-container setup-container';
  
  container.innerHTML = `
    <div class="wizard-tabs">
      <div class="wizard-tab ${state.setupWizardTab === 'courses' ? 'active' : ''}" data-wizard-tab="courses">Courses & NEP Tags</div>
      <div class="wizard-tab ${state.setupWizardTab === 'teachers' ? 'active' : ''}" data-wizard-tab="teachers">Faculty Workloads</div>
      <div class="wizard-tab ${state.setupWizardTab === 'rooms' ? 'active' : ''}" data-wizard-tab="rooms">Classrooms & Labs</div>
      <div class="wizard-tab ${state.setupWizardTab === 'groups' ? 'active' : ''}" data-wizard-tab="groups">Student Enrolment</div>
    </div>
    
    <div class="setup-grid-layout" id="wizard-content-mount">
      <!-- Dynamic Form and Dynamic Data Table render here -->
    </div>
  `;
  
  // Wizard tab click actions
  const tabs = container.querySelectorAll('.wizard-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      state.setupWizardTab = e.target.getAttribute('data-wizard-tab');
      tabs.forEach(t => t.classList.remove('active'));
      e.target.classList.add('active');
      renderWizardContent();
    });
  });
  
  renderWizardContent();
}

function renderWizardContent() {
  const mount = document.getElementById('wizard-content-mount');
  if (!mount) return;
  
  mount.innerHTML = '';
  
  if (state.setupWizardTab === 'courses') {
    renderCoursesSetup(mount);
  } else if (state.setupWizardTab === 'teachers') {
    renderTeachersSetup(mount);
  } else if (state.setupWizardTab === 'rooms') {
    renderRoomsSetup(mount);
  } else if (state.setupWizardTab === 'groups') {
    renderGroupsSetup(mount);
  }
}

// 1. Courses Setup Panel
function renderCoursesSetup(mount) {
  const formHtml = `
    <div class="glass-panel" style="animation: fadeIn 0.3s ease-out;">
      <h3 style="margin-bottom: 1.25rem;"><i class="fas fa-plus-circle" style="color: var(--primary); margin-right: 0.5rem;"></i> Add New Course</h3>
      <form id="add-course-form">
        <div class="form-group">
          <label>Course Name</label>
          <input type="text" id="course-name" class="form-control" placeholder="e.g. Advanced Quantum Theory" required>
        </div>
        <div class="form-group">
          <label>Course Code</label>
          <input type="text" id="course-code" class="form-control" placeholder="e.g. PHY502" required>
        </div>
        <div class="form-group">
          <label>Department</label>
          <select id="course-dept" class="form-control" required>
            ${DEPARTMENTS.map(d => `<option value="${d.id}">${d.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>NEP Course Category</label>
          <select id="course-type" class="form-control" required>
            ${Object.keys(COURSE_TYPES).map(t => `<option value="${t}">${COURSE_TYPES[t].name} (${t})</option>`).join('')}
          </select>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
          <div class="form-group">
            <label>Weekly Credits</label>
            <input type="number" id="course-credits" class="form-control" value="4" min="1" max="6" required>
          </div>
          <div class="form-group">
            <label>Slot Session Duration</label>
            <select id="course-duration" class="form-control">
              <option value="1">1 Period (Theory)</option>
              <option value="2">2 Periods (Lab/Practical)</option>
            </select>
          </div>
        </div>
        <button type="submit" class="btn btn-primary" style="width: 100%; justify-content: center; margin-top: 0.5rem;"><i class="fas fa-save"></i> Save Course</button>
      </form>
    </div>
  `;
  
  const tableRows = state.courses.map(course => {
    const dept = DEPARTMENTS.find(d => d.id === course.deptId);
    const typeObj = COURSE_TYPES[course.type];
    return `
      <tr>
        <td><strong>${course.code}</strong></td>
        <td>${course.name}</td>
        <td><span class="type-tag" style="background-color: ${typeObj.color}22; color: ${typeObj.color}; border: 1px solid ${typeObj.color}44;">${course.type}</span></td>
        <td><span style="font-size: 0.8rem; color: var(--text-muted);">${dept ? dept.name : course.deptId}</span></td>
        <td>${course.credits} Credits</td>
        <td style="text-align: center;">
          <button class="btn btn-danger btn-delete-course" data-id="${course.id}" style="padding: 0.4rem 0.6rem; font-size: 0.75rem;"><i class="fas fa-trash"></i></button>
        </td>
      </tr>
    `;
  }).join('');

  const listHtml = `
    <div class="glass-panel" style="animation: fadeIn 0.3s ease-out;">
      <h3 style="margin-bottom: 1.25rem;">Active Courses List</h3>
      <div class="data-table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Name</th>
              <th>Category</th>
              <th>Department</th>
              <th>Credits</th>
              <th style="text-align: center;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows.length > 0 ? tableRows : '<tr><td colspan="6" style="text-align: center; color: var(--text-muted);">No courses defined.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `;
  
  mount.innerHTML = formHtml + listHtml;
  
  // Submit new course
  document.getElementById('add-course-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('course-name').value;
    const code = document.getElementById('course-code').value;
    const deptId = document.getElementById('course-dept').value;
    const type = document.getElementById('course-type').value;
    const credits = parseInt(document.getElementById('course-credits').value, 10);
    const duration = parseInt(document.getElementById('course-duration').value, 10);
    
    const id = `${code.toUpperCase()}-${Math.floor(Math.random()*1000)}`;
    state.courses.push({ id, name, code, deptId, type, credits, duration });
    
    // Clear solver
    invalidateActiveTimetable();
    
    renderWizardContent();
  });
  
  // Delete course
  mount.querySelectorAll('.btn-delete-course').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.currentTarget.getAttribute('data-id');
      state.courses = state.courses.filter(c => c.id !== id);
      invalidateActiveTimetable();
      renderWizardContent();
    });
  });
}

// 2. Teachers Setup Panel
function renderTeachersSetup(mount) {
  // Course choices for specializations checklist
  const courseCheckboxes = state.courses.map(c => `
    <label class="checkbox-item">
      <input type="checkbox" name="teacher-courses" value="${c.id}">
      <span>${c.code} (${c.name.substring(0, 18)}${c.name.length > 18 ? '...' : ''})</span>
    </label>
  `).join('');

  const formHtml = `
    <div class="glass-panel" style="animation: fadeIn 0.3s ease-out;">
      <h3 style="margin-bottom: 1.25rem;"><i class="fas fa-user-plus" style="color: var(--primary); margin-right: 0.5rem;"></i> Add Faculty</h3>
      <form id="add-teacher-form">
        <div class="form-group">
          <label>Faculty Full Name</label>
          <input type="text" id="teacher-name" class="form-control" placeholder="e.g. Dr. Ramesh Kumar" required>
        </div>
        <div class="form-group">
          <label>Email Address</label>
          <input type="email" id="teacher-email" class="form-control" placeholder="ramesh.kumar@edu.in" required>
        </div>
        <div class="form-group">
          <label>Department</label>
          <select id="teacher-dept" class="form-control" required>
            ${DEPARTMENTS.map(d => `<option value="${d.id}">${d.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Max Weekly Hours Workload</label>
          <input type="number" id="teacher-hours" class="form-control" value="16" min="4" max="24" required>
        </div>
        <div class="form-group">
          <label>Specialized Courses / Allowed to Teach</label>
          <div class="checkbox-group">
            ${courseCheckboxes.length > 0 ? courseCheckboxes : '<span style="color: var(--text-dark); font-size: 0.8rem;">Define courses first!</span>'}
          </div>
        </div>
        <button type="submit" class="btn btn-primary" style="width: 100%; justify-content: center; margin-top: 0.5rem;"><i class="fas fa-save"></i> Save Faculty</button>
      </form>
    </div>
  `;

  const tableRows = state.teachers.map(teacher => {
    const dept = DEPARTMENTS.find(d => d.id === teacher.deptId);
    const specs = state.teacherSpecs[teacher.id] || [];
    const specNames = specs.map(cId => {
      const course = state.courses.find(c => c.id === cId);
      return course ? course.code : cId;
    }).join(', ');

    return `
      <tr>
        <td><strong>${teacher.name}</strong></td>
        <td><span style="font-size: 0.8rem; color: var(--text-muted);">${dept ? dept.name : teacher.deptId}</span></td>
        <td>${teacher.maxHours} Hours</td>
        <td>
          <div style="font-size: 0.8rem; color: var(--text-muted); max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${specNames}">
            ${specNames || 'None'}
          </div>
        </td>
        <td style="text-align: center;">
          <button class="btn btn-danger btn-delete-teacher" data-id="${teacher.id}" style="padding: 0.4rem 0.6rem; font-size: 0.75rem;"><i class="fas fa-trash"></i></button>
        </td>
      </tr>
    `;
  }).join('');

  const listHtml = `
    <div class="glass-panel" style="animation: fadeIn 0.3s ease-out;">
      <h3 style="margin-bottom: 1.25rem;">Active Faculty List</h3>
      <div class="data-table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Department</th>
              <th>Max Load</th>
              <th>Specializations</th>
              <th style="text-align: center;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows.length > 0 ? tableRows : '<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">No faculty defined.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `;

  mount.innerHTML = formHtml + listHtml;

  // Submit new teacher
  document.getElementById('add-teacher-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('teacher-name').value;
    const email = document.getElementById('teacher-email').value;
    const deptId = document.getElementById('teacher-dept').value;
    const maxHours = parseInt(document.getElementById('teacher-hours').value, 10);
    
    // Get checked checkboxes
    const checkedBoxes = document.querySelectorAll('input[name="teacher-courses"]:checked');
    const coursesSelected = Array.from(checkedBoxes).map(cb => cb.value);

    const id = `T-${deptId}-${Math.floor(Math.random()*1000)}`;
    state.teachers.push({ id, name, deptId, email, maxHours, preferredSlots: [] });
    state.teacherSpecs[id] = coursesSelected;

    invalidateActiveTimetable();
    renderWizardContent();
  });

  // Delete teacher
  mount.querySelectorAll('.btn-delete-teacher').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.currentTarget.getAttribute('data-id');
      state.teachers = state.teachers.filter(t => t.id !== id);
      delete state.teacherSpecs[id];
      invalidateActiveTimetable();
      renderWizardContent();
    });
  });
}

// 3. Classrooms Setup Panel
function renderRoomsSetup(mount) {
  const formHtml = `
    <div class="glass-panel" style="animation: fadeIn 0.3s ease-out;">
      <h3 style="margin-bottom: 1.25rem;"><i class="fas fa-door-open" style="color: var(--primary); margin-right: 0.5rem;"></i> Add Classroom / Lab</h3>
      <form id="add-room-form">
        <div class="form-group">
          <label>Room Name / Number</label>
          <input type="text" id="room-name" class="form-control" placeholder="e.g. Block C Lab 3" required>
        </div>
        <div class="form-group">
          <label>Room Type</label>
          <select id="room-type" class="form-control" required>
            <option value="theory">Theory Lecture Classroom</option>
            <option value="lab">Computer / Science Laboratory</option>
            <option value="seminar">Seminar Hall / Large Auditorium</option>
          </select>
        </div>
        <div class="form-group">
          <label>Seating Capacity</label>
          <input type="number" id="room-capacity" class="form-control" value="40" min="10" max="200" required>
        </div>
        <button type="submit" class="btn btn-primary" style="width: 100%; justify-content: center; margin-top: 0.5rem;"><i class="fas fa-save"></i> Save Room</button>
      </form>
    </div>
  `;

  const tableRows = state.rooms.map(room => {
    let typeLabel = 'Theory Class';
    let typeColor = 'var(--primary)';
    if (room.type === 'lab') {
      typeLabel = 'Laboratory';
      typeColor = 'var(--success)';
    } else if (room.type === 'seminar') {
      typeLabel = 'Seminar Hall';
      typeColor = 'var(--secondary)';
    }

    return `
      <tr>
        <td><strong>${room.name}</strong></td>
        <td><span class="type-tag" style="background-color: ${typeColor}15; color: ${typeColor}; border: 1px solid ${typeColor}33;">${typeLabel}</span></td>
        <td>${room.capacity} Students</td>
        <td style="text-align: center;">
          <button class="btn btn-danger btn-delete-room" data-id="${room.id}" style="padding: 0.4rem 0.6rem; font-size: 0.75rem;"><i class="fas fa-trash"></i></button>
        </td>
      </tr>
    `;
  }).join('');

  const listHtml = `
    <div class="glass-panel" style="animation: fadeIn 0.3s ease-out;">
      <h3 style="margin-bottom: 1.25rem;">Active Rooms List</h3>
      <div class="data-table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>Room Name</th>
              <th>Room Type</th>
              <th>Capacity</th>
              <th style="text-align: center;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows.length > 0 ? tableRows : '<tr><td colspan="4" style="text-align: center; color: var(--text-muted);">No rooms defined.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `;

  mount.innerHTML = formHtml + listHtml;

  // Submit new room
  document.getElementById('add-room-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('room-name').value;
    const type = document.getElementById('room-type').value;
    const capacity = parseInt(document.getElementById('room-capacity').value, 10);

    const id = `R-${Math.floor(Math.random()*1000)}`;
    state.rooms.push({ id, name, type, capacity });

    invalidateActiveTimetable();
    renderWizardContent();
  });

  // Delete room
  mount.querySelectorAll('.btn-delete-room').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.currentTarget.getAttribute('data-id');
      state.rooms = state.rooms.filter(r => r.id !== id);
      invalidateActiveTimetable();
      renderWizardContent();
    });
  });
}

// 4. Student Groups Setup Panel
function renderGroupsSetup(mount) {
  // Course choices for group syllabus
  const courseCheckboxes = state.courses.map(c => `
    <label class="checkbox-item">
      <input type="checkbox" name="group-courses" value="${c.id}">
      <span>${c.code} [${c.type}]</span>
    </label>
  `).join('');

  const formHtml = `
    <div class="glass-panel" style="animation: fadeIn 0.3s ease-out;">
      <h3 style="margin-bottom: 1.25rem;"><i class="fas fa-users-cog" style="color: var(--primary); margin-right: 0.5rem;"></i> Add Student Group</h3>
      <form id="add-group-form">
        <div class="form-group">
          <label>Cohort Name / Section</label>
          <input type="text" id="group-name" class="form-control" placeholder="e.g. B.Sc. Physics - Sem I" required>
        </div>
        <div class="form-group">
          <label>Home Department</label>
          <select id="group-dept" class="form-control" required>
            ${DEPARTMENTS.map(d => `<option value="${d.id}">${d.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Group Student Strength</label>
          <input type="number" id="group-size" class="form-control" value="30" min="5" max="100" required>
        </div>
        <div class="form-group">
          <label>Academic Program Curriculum (Core & Electives Selected)</label>
          <div class="checkbox-group">
            ${courseCheckboxes.length > 0 ? courseCheckboxes : '<span style="color: var(--text-dark); font-size: 0.8rem;">Define courses first!</span>'}
          </div>
        </div>
        <button type="submit" class="btn btn-primary" style="width: 100%; justify-content: center; margin-top: 0.5rem;"><i class="fas fa-save"></i> Save Cohort</button>
      </form>
    </div>
  `;

  const tableRows = state.studentGroups.map(group => {
    const dept = DEPARTMENTS.find(d => d.id === group.deptId);
    const syllabusCodes = group.courses.map(cId => {
      const course = state.courses.find(c => c.id === cId);
      return course ? course.code : cId;
    }).join(', ');

    return `
      <tr>
        <td><strong>${group.name}</strong></td>
        <td><span style="font-size: 0.8rem; color: var(--text-muted);">${dept ? dept.name : group.deptId}</span></td>
        <td>${group.size} Students</td>
        <td>
          <div style="font-size: 0.8rem; color: var(--text-muted); max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${syllabusCodes}">
            ${syllabusCodes || 'None'}
          </div>
        </td>
        <td style="text-align: center;">
          <button class="btn btn-danger btn-delete-group" data-id="${group.id}" style="padding: 0.4rem 0.6rem; font-size: 0.75rem;"><i class="fas fa-trash"></i></button>
        </td>
      </tr>
    `;
  }).join('');

  const listHtml = `
    <div class="glass-panel" style="animation: fadeIn 0.3s ease-out;">
      <h3 style="margin-bottom: 1.25rem;">Active Student Groups</h3>
      <div class="data-table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>Group Name</th>
              <th>Department</th>
              <th>Strength</th>
              <th>Curriculum Courses</th>
              <th style="text-align: center;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows.length > 0 ? tableRows : '<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">No student groups defined.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `;

  mount.innerHTML = formHtml + listHtml;

  // Submit new group
  document.getElementById('add-group-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('group-name').value;
    const deptId = document.getElementById('group-dept').value;
    const size = parseInt(document.getElementById('group-size').value, 10);
    
    // Get checked courses
    const checkedBoxes = document.querySelectorAll('input[name="group-courses"]:checked');
    const coursesSelected = Array.from(checkedBoxes).map(cb => cb.value);

    const id = `G-${deptId}-${Math.floor(Math.random()*1000)}`;
    state.studentGroups.push({ id, name, deptId, size, courses: coursesSelected });

    invalidateActiveTimetable();
    renderWizardContent();
  });

  // Delete group
  mount.querySelectorAll('.btn-delete-group').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.currentTarget.getAttribute('data-id');
      state.studentGroups = state.studentGroups.filter(g => g.id !== id);
      invalidateActiveTimetable();
      renderWizardContent();
    });
  });
}

function invalidateActiveTimetable() {
  state.bestGenes = null;
  state.solver = null;
  state.clashes = [];
  state.warnings = [];
  state.history = [];
  state.generation = 0;
  state.fitness = 0;
}

/* ==========================================================================
   VIEW RENDERING: SOLVER PANEL
   ========================================================================== */
function renderSolverPanel(container) {
  container.className = 'view-container solver-layout';
  
  const isGenerated = state.bestGenes !== null;
  
  let statusText = 'Ready to Generate';
  let dotClass = '';
  
  if (state.isGenerating) {
    statusText = 'Generating Timetable...';
    dotClass = 'generating';
  } else if (isGenerated) {
    statusText = 'Timetable Generated Successfully';
    dotClass = 'completed';
  }
  
  const leftPanelHtml = `
    <div class="solver-status-card">
      <div class="glass-panel">
        <h3 style="margin-bottom: 1rem;">AI Engine Controls</h3>
        
        <div class="status-indicator">
          <div class="status-dot ${dotClass}"></div>
          <span>${statusText}</span>
        </div>
        
        <div class="metrics-list" style="margin-top: 1.5rem;">
          <div class="metric-row">
            <label>Current Generation</label>
            <span id="metric-gen">${state.generation}</span>
          </div>
          <div class="metric-row">
            <label>Best Fitness Score</label>
            <span id="metric-fit">${state.fitness.toFixed(0)} / 10000</span>
          </div>
          <div class="metric-row">
            <label>Active Conflicts</label>
            <span id="metric-clash" style="color: ${state.clashes.length > 0 ? 'var(--error)' : 'var(--success)'};">
              ${state.clashes.length} Hard Clashes
            </span>
          </div>
          <div class="metric-row">
            <label>Soft Warnings</label>
            <span id="metric-warn" style="color: ${state.warnings.length > 0 ? 'var(--warning)' : 'var(--text-muted)'};">
              ${state.warnings.length} Warnings
            </span>
          </div>
        </div>
        
        <div style="display: flex; flex-direction: column; gap: 0.75rem; margin-top: 1.5rem;">
          <button id="btn-start-solve" class="btn btn-primary" ${state.isGenerating ? 'disabled' : ''}>
            <i class="fas fa-play"></i> Start AI Generation
          </button>
          <button id="btn-stop-solve" class="btn btn-danger" ${!state.isGenerating ? 'disabled' : ''}>
            <i class="fas fa-stop"></i> Stop / Pause
          </button>
          <button id="btn-reset-solve" class="btn btn-secondary" ${state.isGenerating ? 'disabled' : ''}>
            <i class="fas fa-sync-alt"></i> Reset Solver
          </button>
        </div>
      </div>
    </div>
  `;
  
  const rightPanelHtml = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <div class="glass-panel chart-panel">
        <h3>AI Optimisation Progress (Genetic Fitness Curve)</h3>
        <div class="chart-container">
          <canvas id="fitness-chart-canvas"></canvas>
        </div>
      </div>
      
      <div class="glass-panel">
        <h3>Active Constraints Validation Report</h3>
        <div class="clashes-panel">
          <ul class="clashes-list" id="solver-clashes-mount">
            <!-- Dynamic list of clashes -->
          </ul>
        </div>
      </div>
    </div>
  `;
  
  container.innerHTML = leftPanelHtml + rightPanelHtml;
  
  // Render active clash list and canvas chart
  renderClashesList();
  drawChart();
  
  // Bind Solver Actions
  document.getElementById('btn-start-solve').addEventListener('click', startSolving);
  document.getElementById('btn-stop-solve').addEventListener('click', stopSolving);
  document.getElementById('btn-reset-solve').addEventListener('click', resetSolving);
}

function renderClashesList() {
  const mount = document.getElementById('solver-clashes-mount');
  if (!mount) return;
  
  mount.innerHTML = '';
  
  if (state.clashes.length === 0 && state.warnings.length === 0) {
    mount.innerHTML = `
      <div class="clash-empty">
        <i class="fas fa-check-circle" style="color: var(--success); font-size: 2rem; margin-bottom: 0.5rem; display: block;"></i>
        <span>No hard constraint conflicts. Timetable is 100% valid!</span>
      </div>
    `;
    return;
  }
  
  // Render Hard clashes (rose icon)
  state.clashes.forEach(clash => {
    const li = document.createElement('li');
    li.className = 'clash-item';
    li.innerHTML = `
      <i class="fas fa-exclamation-triangle"></i>
      <div>
        <strong style="color: var(--error);">[HARD CLASH]</strong> ${clash.message}
      </div>
    `;
    mount.appendChild(li);
  });
  
  // Render Soft warnings (amber icon)
  state.warnings.forEach(warn => {
    const li = document.createElement('li');
    li.className = 'clash-item';
    li.style.color = '#fde047';
    li.style.borderBottomColor = 'rgba(245,158,11,0.08)';
    li.innerHTML = `
      <i class="fas fa-info-circle" style="color: var(--warning);"></i>
      <div>
        <strong style="color: var(--warning);">[SOFT WARNING]</strong> ${warn.message}
      </div>
    `;
    mount.appendChild(li);
  });
}

function startSolving() {
  if (state.isGenerating) return;
  
  // Initialize solver if not already created
  if (!state.solver) {
    state.solver = new TimetableSolver({
      courses: state.courses,
      teachers: state.teachers,
      teacherSpecs: state.teacherSpecs,
      rooms: state.rooms,
      studentGroups: state.studentGroups,
      days: state.days,
      slots: state.slots
    });
    state.solver.initPopulation();
  }
  
  state.isGenerating = true;
  renderActiveView(); // Update buttons and layout
  
  state.solver.start(
    // Step callback
    (gen, best, history) => {
      state.generation = gen;
      state.fitness = best.fitness;
      state.clashes = best.clashes;
      state.warnings = best.warnings;
      state.history = history;
      state.bestGenes = best.genes;
      
      // Update UI elements directly to prevent full re-render flickering
      const metricGen = document.getElementById('metric-gen');
      const metricFit = document.getElementById('metric-fit');
      const metricClash = document.getElementById('metric-clash');
      const metricWarn = document.getElementById('metric-warn');
      
      if (metricGen) metricGen.textContent = gen;
      if (metricFit) metricFit.textContent = `${best.fitness.toFixed(0)} / 10000`;
      
      if (metricClash) {
        metricClash.textContent = `${best.clashes.length} Hard Clashes`;
        metricClash.style.color = best.clashes.length > 0 ? 'var(--error)' : 'var(--success)';
      }
      
      if (metricWarn) {
        metricWarn.textContent = `${best.warnings.length} Warnings`;
        metricWarn.style.color = best.warnings.length > 0 ? 'var(--warning)' : 'var(--text-muted)';
      }
      
      renderClashesList();
      drawChart();
    },
    // Complete callback
    (best) => {
      state.isGenerating = false;
      state.bestGenes = best.genes;
      renderActiveView(); // fully re-render to reflect completion state
    }
  );
}

function stopSolving() {
  if (!state.isGenerating) return;
  
  if (state.solver) {
    state.solver.stop();
  }
  state.isGenerating = false;
  renderActiveView();
}

function resetSolving() {
  invalidateActiveTimetable();
  renderActiveView();
}

// Draw custom canvas history graph (no libraries)
function drawChart() {
  const canvas = document.getElementById('fitness-chart-canvas');
  if (!canvas) return;
  
  const ctx = canvas.getContext('2d');
  
  // Set resolution correctly
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;
  
  const width = canvas.width;
  const height = canvas.height;
  
  ctx.clearRect(0, 0, width, height);
  
  // Background grids
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 1;
  const gridLines = 5;
  for (let i = 1; i < gridLines; i++) {
    const y = (height / gridLines) * i;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
    
    const x = (width / gridLines) * i;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  
  const history = state.history;
  if (!history || history.length === 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.font = '14px Outfit';
    ctx.textAlign = 'center';
    ctx.fillText('No history data. Click Start AI Generation.', width / 2, height / 2);
    return;
  }
  
  // Scaling factors
  const maxGen = Math.max(...history.map(h => h.generation), 1);
  const maxFit = 10000;
  
  // Helper to map values to coordinates
  const getX = (gen) => (gen / maxGen) * (width - 40) + 20;
  const getY = (fit) => height - ((fit / maxFit) * (height - 40) + 20);
  
  // Draw Fitness Line (Purple Gradient)
  ctx.beginPath();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#6366f1';
  
  history.forEach((h, idx) => {
    const x = getX(h.generation);
    const y = getY(h.fitness);
    
    if (idx === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });
  ctx.stroke();
  
  // Draw Clashes Line (Red Line)
  ctx.beginPath();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#f43f5e';
  
  history.forEach((h, idx) => {
    const x = getX(h.generation);
    // Scale clashes: 0 clashes = high (top), 30 clashes = low (bottom)
    const clashScaled = Math.max(0, 10000 - h.clashes * 400); // 25 clashes zeroes it out
    const y = getY(clashScaled);
    
    if (idx === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });
  ctx.stroke();
  
  // Label values
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Fitness: 10000', 5, 15);
  ctx.fillText('Fitness: 0', 5, height - 5);
  
  ctx.textAlign = 'right';
  ctx.fillText(`Gen: ${maxGen}`, width - 5, height - 5);
  
  // Legend
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6366f1';
  ctx.fillRect(80, 8, 12, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('Fitness', 98, 15);
  
  ctx.fillStyle = '#f43f5e';
  ctx.fillRect(160, 8, 12, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('Clash count (inverted)', 178, 15);
}

/* ==========================================================================
   VIEW RENDERING: TIMETABLE GRID
   ========================================================================== */
function renderTimetableGrid(container) {
  container.className = 'view-container';
  
  const isGenerated = state.bestGenes !== null;
  
  if (!isGenerated) {
    container.innerHTML = `
      <div class="glass-panel" style="text-align: center; padding: 4rem 2rem;">
        <i class="fas fa-calendar-times" style="font-size: 4rem; color: var(--text-dark); margin-bottom: 1.5rem;"></i>
        <h2 style="margin-bottom: 0.5rem;">No Timetable Active</h2>
        <p style="color: var(--text-muted); max-width: 500px; margin: 0 auto 2rem; line-height: 1.6;">
          You need to generate a schedule using the AI Solver first. The genetic algorithm will balance all core classes, faculty availabilities, and multidisciplinary electives.
        </p>
        <button id="grid-btn-solve" class="btn btn-primary"><i class="fas fa-brain"></i> Open Solver & Generate</button>
      </div>
    `;
    
    document.getElementById('grid-btn-solve').addEventListener('click', () => {
      state.activeTab = 'solver';
      updateActiveSidebarNav();
      renderActiveView();
    });
    return;
  }
  
  // Build Dynamic Filter Bar options
  let filterOptionsHtml = '';
  if (state.filterType === 'group') {
    filterOptionsHtml = state.studentGroups.map(g => `<option value="${g.id}" ${state.filterValue === g.id ? 'selected' : ''}>${g.name}</option>`).join('');
  } else if (state.filterType === 'teacher') {
    filterOptionsHtml = state.teachers.map(t => `<option value="${t.id}" ${state.filterValue === t.id ? 'selected' : ''}>${t.name}</option>`).join('');
  } else if (state.filterType === 'room') {
    filterOptionsHtml = state.rooms.map(r => `<option value="${r.id}" ${state.filterValue === r.id ? 'selected' : ''}>${r.name}</option>`).join('');
  }
  
  container.innerHTML = `
    <div class="glass-panel filter-bar">
      <div class="filter-group">
        <label><i class="fas fa-filter"></i> Schedule View:</label>
        <select id="grid-filter-type" class="form-control" style="width: 150px;">
          <option value="group" ${state.filterType === 'group' ? 'selected' : ''}>Student Group</option>
          <option value="teacher" ${state.filterType === 'teacher' ? 'selected' : ''}>Faculty Member</option>
          <option value="room" ${state.filterType === 'room' ? 'selected' : ''}>Classroom / Lab</option>
        </select>
      </div>
      
      <div class="filter-group">
        <select id="grid-filter-value" class="form-control" style="width: 250px;">
          ${filterOptionsHtml}
        </select>
      </div>
      
      <div style="margin-left: auto; display: flex; gap: 0.75rem;">
        <button id="btn-print-grid" class="btn btn-secondary"><i class="fas fa-print"></i> Print Timetable</button>
        <button id="btn-export-csv" class="btn btn-secondary"><i class="fas fa-download"></i> Export CSV</button>
      </div>
    </div>

    ${state.selectedSessionForSwap ? `
      <div class="glass-panel" style="background: rgba(168,85,247,0.1); border: 1px dashed var(--secondary); margin-bottom: 1.5rem; display: flex; align-items: center; justify-content: space-between;">
        <span>
          <i class="fas fa-info-circle" style="color: var(--secondary); margin-right: 0.5rem;"></i>
          <strong>Interactive Editing Mode:</strong> Click any cell slot outline in the grid below to move the selected course <strong>${state.solver.sessions.find(s => s.id === state.selectedSessionForSwap)?.courseName}</strong> into that slot.
        </span>
        <button id="btn-cancel-swap" class="btn btn-secondary" style="padding: 0.4rem 0.8rem; font-size: 0.8rem;">Cancel Move</button>
      </div>
    ` : ''}

    <div class="timetable-outer-container">
      <div class="timetable-grid" id="grid-body">
        <!-- Headers and Grid sessions are rendered here -->
      </div>
    </div>
  `;
  
  // Bind filters change
  document.getElementById('grid-filter-type').addEventListener('change', (e) => {
    state.filterType = e.target.value;
    // Set default value
    if (state.filterType === 'group') state.filterValue = state.studentGroups[0]?.id || '';
    else if (state.filterType === 'teacher') state.filterValue = state.teachers[0]?.id || '';
    else if (state.filterType === 'room') state.filterValue = state.rooms[0]?.id || '';
    
    renderActiveView();
  });
  
  document.getElementById('grid-filter-value').addEventListener('change', (e) => {
    state.filterValue = e.target.value;
    renderActiveView();
  });
  
  if (state.selectedSessionForSwap) {
    document.getElementById('btn-cancel-swap').addEventListener('click', () => {
      state.selectedSessionForSwap = null;
      renderActiveView();
    });
  }
  
  document.getElementById('btn-print-grid').addEventListener('click', () => {
    window.print();
  });
  
  document.getElementById('btn-export-csv').addEventListener('click', exportToCSV);

  renderGridBody();
}

function renderGridBody() {
  const grid = document.getElementById('grid-body');
  if (!grid) return;
  
  grid.innerHTML = '';
  
  // 1. Column headers (Empty corner and 5 days)
  const corner = document.createElement('div');
  corner.className = 'grid-cell grid-header';
  corner.textContent = 'Time / Period';
  grid.appendChild(corner);
  
  state.days.forEach(day => {
    const dayHeader = document.createElement('div');
    dayHeader.className = 'grid-cell grid-header';
    dayHeader.textContent = day;
    grid.appendChild(dayHeader);
  });
  
  // Map sessions of current active filter
  const activeSessions = state.solver.sessions.filter(sess => {
    const gene = state.bestGenes[sess.id];
    if (!gene) return false;
    
    if (state.filterType === 'group') {
      return sess.studentGroupIds.includes(state.filterValue);
    } else if (state.filterType === 'teacher') {
      return sess.teacherId === state.filterValue;
    } else if (state.filterType === 'room') {
      return gene.roomId === state.filterValue;
    }
    return false;
  });
  
  // Help construct grid matrices
  // 2. Loop through each time period
  state.slots.forEach(slot => {
    // Time Column cell
    const timeCell = document.createElement('div');
    timeCell.className = 'grid-cell time-col-cell';
    timeCell.innerHTML = `<span>P${slot.id}</span>${slot.time.split(' - ').join('<br>')}`;
    grid.appendChild(timeCell);
    
    // 3. For each day (1 to 5)
    for (let dayIdx = 1; dayIdx <= state.days.length; dayIdx++) {
      const cell = document.createElement('div');
      cell.className = 'grid-cell';
      cell.setAttribute('data-day', dayIdx);
      cell.setAttribute('data-period', slot.id);
      
      // Match sessions scheduled in this day/period
      const matchingSessions = activeSessions.filter(sess => {
        const gene = state.bestGenes[sess.id];
        if (!gene) return false;
        
        // Match start period, or cover duration 2
        return gene.day === dayIdx && (gene.period === slot.id || (sess.duration === 2 && gene.period + 1 === slot.id));
      });
      
      // If we are in interactive editing/swap mode:
      if (state.selectedSessionForSwap) {
        cell.classList.add('swap-target');
        
        cell.addEventListener('click', (e) => {
          // Avoid triggering on child element card click
          if (e.target !== cell && !e.target.classList.contains('swap-target')) return;
          
          const targetDay = parseInt(cell.getAttribute('data-day'), 10);
          const targetPeriod = parseInt(cell.getAttribute('data-period'), 10);
          
          performManualSwap(state.selectedSessionForSwap, targetDay, targetPeriod);
        });
      }
      
      matchingSessions.forEach(sess => {
        const gene = state.bestGenes[sess.id];
        const isStartSlot = gene.period === slot.id;
        
        // Only draw the card on the starting slot
        if (isStartSlot) {
          const card = document.createElement('div');
          card.className = `session-card ${sess.duration === 2 ? 'duration-2' : ''}`;
          
          if (state.selectedSessionForSwap === sess.id) {
            card.classList.add('selected-for-swap');
          }
          
          // Color code course tags
          const courseTypeColor = COURSE_TYPES[sess.type]?.color || 'var(--primary)';
          card.style.borderLeftColor = courseTypeColor;
          
          // Check if this session has associated clashes or warnings
          const sessionClashes = state.clashes.filter(c => c.sessionId === sess.id || c.conflictSessionId === sess.id);
          const sessionWarnings = state.warnings.filter(w => w.sessionId === sess.id);
          
          let alertIndicator = '';
          if (sessionClashes.length > 0) {
            alertIndicator = `<div class="warning-indicator" title="${sessionClashes.map(c => c.message).join('\n')}" style="color: var(--error);"><i class="fas fa-exclamation-circle"></i></div>`;
          } else if (sessionWarnings.length > 0) {
            alertIndicator = `<div class="warning-indicator" title="${sessionWarnings.map(w => w.message).join('\n')}"><i class="fas fa-info-circle"></i></div>`;
          }
          
          const teacherName = state.teachers.find(t => t.id === sess.teacherId)?.name || 'Unassigned';
          const roomName = state.rooms.find(r => r.id === gene.roomId)?.name || 'TBD';
          
          card.innerHTML = `
            ${alertIndicator}
            <div class="card-course">${sess.courseCode}: ${sess.courseName}</div>
            <div class="card-teacher"><i class="fas fa-chalkboard-teacher" style="font-size:0.65rem;"></i> ${teacherName}</div>
            <div class="card-details">
              <span class="card-room"><i class="fas fa-door-open" style="font-size:0.6rem;"></i> ${roomName}</span>
              <span class="card-tag" style="background-color: ${courseTypeColor}15; color: ${courseTypeColor}; border: 1px solid ${courseTypeColor}33;">${sess.type}</span>
            </div>
          `;
          
          // Handle Card Selection for Swapping
          card.addEventListener('click', (e) => {
            e.stopPropagation(); // Stop click propagating to cell
            
            // Show session info popup
            showSessionDetailModal(sess, gene, sessionClashes, sessionWarnings);
          });
          
          cell.appendChild(card);
        } else {
          // If duration is 2, the second slot should be visually merged/occupied.
          const overlayText = document.createElement('div');
          overlayText.style.fontSize = '0.65rem';
          overlayText.style.color = 'var(--text-dark)';
          overlayText.style.textAlign = 'center';
          overlayText.style.marginTop = '1rem';
          overlayText.innerHTML = `<i class="fas fa-arrow-up"></i> Continued Lab`;
          cell.appendChild(overlayText);
        }
      });
      
      grid.appendChild(cell);
    }
  });
}

function showSessionDetailModal(session, gene, clashes, warnings) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  
  const teacher = state.teachers.find(t => t.id === session.teacherId);
  const room = state.rooms.find(r => r.id === gene.roomId);
  const groupNames = session.studentGroupNames.join(', ');
  
  overlay.innerHTML = `
    <div class="modal-card">
      <div class="modal-header">
        <h3>Class Session Details</h3>
        <button class="modal-close"><i class="fas fa-times"></i></button>
      </div>
      
      <div class="modal-body">
        <div class="modal-body-row">
          <span class="label">Course Name:</span>
          <span class="value">${session.courseName} (${session.courseCode})</span>
        </div>
        <div class="modal-body-row">
          <span class="label">NEP Category:</span>
          <span class="value" style="color: ${COURSE_TYPES[session.type]?.color}; font-weight: 700;">
            ${COURSE_TYPES[session.type]?.name} (${session.type})
          </span>
        </div>
        <div class="modal-body-row">
          <span class="label">Assigned Faculty:</span>
          <span class="value">${teacher ? teacher.name : 'Unassigned'}</span>
        </div>
        <div class="modal-body-row">
          <span class="label">Assigned Room:</span>
          <span class="value">${room ? `${room.name} (${room.type})` : 'TBD'}</span>
        </div>
        <div class="modal-body-row">
          <span class="label">Student Cohort:</span>
          <span class="value" style="font-size: 0.8rem; text-align: right;">${groupNames} (${session.totalStudents} total students)</span>
        </div>
        <div class="modal-body-row">
          <span class="label">Time:</span>
          <span class="value">Day ${gene.day} (Period ${gene.period}${session.duration > 1 ? ` - ${gene.period+1}` : ''})</span>
        </div>
        
        ${clashes.length > 0 ? `
          <div style="background: rgba(244, 63, 94, 0.1); border: 1px solid var(--error); padding: 0.75rem; border-radius: var(--radius-sm); margin-top: 0.5rem;">
            <strong style="color: var(--error); font-size: 0.85rem;"><i class="fas fa-exclamation-triangle"></i> Hard Conflicts:</strong>
            <p style="color: #fca5a5; font-size: 0.75rem; line-height: 1.4; margin-top: 0.25rem;">
              ${clashes.map(c => c.message).join('<br>')}
            </p>
          </div>
        ` : ''}

        ${warnings.length > 0 ? `
          <div style="background: rgba(245, 158, 11, 0.1); border: 1px solid var(--warning); padding: 0.75rem; border-radius: var(--radius-sm); margin-top: 0.5rem;">
            <strong style="color: var(--warning); font-size: 0.85rem;"><i class="fas fa-info-circle"></i> Soft Constraints Warnings:</strong>
            <p style="color: #fde047; font-size: 0.75rem; line-height: 1.4; margin-top: 0.25rem;">
              ${warnings.map(w => w.message).join('<br>')}
            </p>
          </div>
        ` : ''}
        
        <div style="display: flex; gap: 0.5rem; margin-top: 1rem;">
          <button id="btn-modal-swap" class="btn btn-primary" style="flex-grow: 1; justify-content: center;">
            <i class="fas fa-arrows-alt"></i> Relocate / Swap Slot
          </button>
          <button id="btn-modal-close" class="btn btn-secondary" style="justify-content: center;">
            Close
          </button>
        </div>
      </div>
    </div>
  `;
  
  document.body.appendChild(overlay);
  
  // Close triggers
  const closeModal = () => {
    overlay.remove();
  };
  overlay.querySelector('.modal-close').addEventListener('click', closeModal);
  overlay.querySelector('#btn-modal-close').addEventListener('click', closeModal);
  
  // Select for Swap Move
  overlay.querySelector('#btn-modal-swap').addEventListener('click', () => {
    state.selectedSessionForSwap = session.id;
    closeModal();
    renderActiveView(); // Refresh layout to enter interactive mode
  });
}

function performManualSwap(sessionId, targetDay, targetPeriod) {
  const session = state.solver.sessions.find(s => s.id === sessionId);
  if (!session) return;
  
  // Make sure duration 2 doesn't exceed period boundaries
  if (session.duration === 2 && (targetPeriod === 4 || targetPeriod === 6)) {
    alert("Warning: Cannot place a 2-period lab starting at Period 4 (wraps to lunch) or Period 6 (exceeds day length).");
    state.selectedSessionForSwap = null;
    renderActiveView();
    return;
  }
  
  // Check if there is already a class at that slot to swap with, or just move to empty
  const currentGene = state.bestGenes[sessionId];
  
  // Apply the change
  state.bestGenes[sessionId] = {
    day: targetDay,
    period: targetPeriod,
    roomId: currentGene.roomId // keep same room for simplicity, or we can choose a random matching room type
  };
  
  // Re-evaluate the entire timetable constraints
  const evaluation = state.solver.evaluateFitness(state.bestGenes);
  state.clashes = evaluation.clashes;
  state.warnings = evaluation.warnings;
  state.fitness = evaluation.fitness;
  
  // Exit swap mode
  state.selectedSessionForSwap = null;
  renderActiveView();
}

function exportToCSV() {
  if (!state.solver || !state.bestGenes) return;
  
  let csv = 'Course Code,Course Name,Category,Faculty,Room,Day,Period,Duration,Student Cohorts\n';
  
  state.solver.sessions.forEach(sess => {
    const gene = state.bestGenes[sess.id];
    if (!gene) return;
    
    const teacher = state.teachers.find(t => t.id === sess.teacherId)?.name || 'Unassigned';
    const room = state.rooms.find(r => r.id === gene.roomId)?.name || 'TBD';
    const dayName = state.days[gene.day - 1] || `Day ${gene.day}`;
    
    csv += `"${sess.courseCode}","${sess.courseName}","${sess.type}","${teacher}","${room}","${dayName}",${gene.period},${sess.duration},"${sess.studentGroupNames.join('; ')}"\n`;
  });
  
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `NEP_Timetable_Export_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/* ==========================================================================
   VIEW RENDERING: NEP AUDIT SCORECARD
   ========================================================================== */
function renderNEPAudit(container) {
  container.className = 'view-container';
  
  const complianceScore = calculateNEPScore();
  const isGenerated = state.bestGenes !== null;
  
  // Detailed audit points
  const auditDetails = checkNEPRequirements();
  
  let scoreClass = 'fail';
  if (complianceScore >= 80) scoreClass = 'pass';
  else if (complianceScore >= 50) scoreClass = 'warning';

  container.innerHTML = `
    <div class="glass-panel" style="margin-bottom: 2rem; border-left: 6px solid ${complianceScore >= 80 ? 'var(--success)' : 'var(--warning)'};">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <div>
          <h2 style="font-size: 1.5rem; margin-bottom: 0.5rem;">NEP 2020 Timetabling Audit scorecard</h2>
          <p style="color: var(--text-muted); font-size: 0.9rem;">
            Evaluation of current scheduled structures against UGC curriculum frameworks.
          </p>
        </div>
        <div style="text-align: center;">
          <div style="font-size: 3rem; font-weight: 800; font-family: var(--font-heading);" class="${scoreClass}">${complianceScore}%</div>
          <span style="font-size: 0.8rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">NEP Compliance Score</span>
        </div>
      </div>
    </div>

    <div class="audit-layout">
      <div class="glass-panel guidelines-card">
        <h3 style="margin-bottom: 1rem;"><i class="fas fa-clipboard-check" style="color: var(--success); margin-right: 0.5rem;"></i> NEP Policy Guidelines Status</h3>
        
        <div class="guideline-item">
          <div class="guideline-status-icon ${auditDetails.multidisciplinary.passed ? 'success' : 'warning'}">
            <i class="fas ${auditDetails.multidisciplinary.passed ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
          </div>
          <div class="guideline-info">
            <h4>Multidisciplinary Stream Diversity (Major / Minor Options)</h4>
            <p>${auditDetails.multidisciplinary.message}</p>
          </div>
        </div>

        <div class="guideline-item">
          <div class="guideline-status-icon ${auditDetails.commonSlots.passed ? 'success' : 'warning'}">
            <i class="fas ${auditDetails.commonSlots.passed ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
          </div>
          <div class="guideline-info">
            <h4>Parallel Common Blocks for Electives (SEC/VAC/AEC)</h4>
            <p>${auditDetails.commonSlots.message}</p>
          </div>
        </div>

        <div class="guideline-item">
          <div class="guideline-status-icon ${auditDetails.workload.passed ? 'success' : 'warning'}">
            <i class="fas ${auditDetails.workload.passed ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
          </div>
          <div class="guideline-info">
            <h4>Faculty Credit Workload Balance</h4>
            <p>${auditDetails.workload.message}</p>
          </div>
        </div>

        <div class="guideline-item">
          <div class="guideline-status-icon ${auditDetails.noClashes.passed ? 'success' : 'warning'}">
            <i class="fas ${auditDetails.noClashes.passed ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
          </div>
          <div class="guideline-info">
            <h4>Timetable Clash-Free Verification</h4>
            <p>${auditDetails.noClashes.message}</p>
          </div>
        </div>
      </div>

      <div class="glass-panel">
        <h3 style="margin-bottom: 1.25rem;"><i class="fas fa-chart-pie" style="color: var(--primary); margin-right: 0.5rem;"></i> Curriculum Distribution (Credits)</h3>
        <p style="color: var(--text-muted); font-size: 0.85rem; line-height: 1.5; margin-bottom: 1.5rem;">
          Breakdown of total credit structures scheduled across the college by course categories as defined under Choice-Based Credit System (CBCS).
        </p>
        
        <div style="display: flex; flex-direction: column; gap: 1rem;">
          ${renderCreditDistributionBars()}
        </div>
      </div>
    </div>
  `;
}

function calculateNEPScore() {
  if (state.bestGenes === null) return 0;
  
  const audits = checkNEPRequirements();
  let score = 0;
  if (audits.multidisciplinary.passed) score += 25;
  if (audits.commonSlots.passed) score += 30;
  if (audits.workload.passed) score += 20;
  if (audits.noClashes.passed) score += 25;
  
  return score;
}

function checkNEPRequirements() {
  const reports = {
    multidisciplinary: { passed: false, message: 'No timetable generated yet.' },
    commonSlots: { passed: false, message: 'No timetable generated yet.' },
    workload: { passed: false, message: 'No timetable generated yet.' },
    noClashes: { passed: false, message: 'No timetable generated yet.' }
  };
  
  if (state.bestGenes === null) return reports;

  // 1. Multidisciplinary options check
  // Check if we have active student groups with courses spanning outside their core major.
  const hasMultidisciplinaryOption = state.studentGroups.some(g => {
    // Check if group curriculum has MDC, SEC, or VAC from different departments
    const groupCourses = state.courses.filter(c => g.courses.includes(c.id));
    const majorCount = groupCourses.filter(c => c.type === 'MC').length;
    const nonMajorCount = groupCourses.filter(c => c.type !== 'MC').length;
    return majorCount > 0 && nonMajorCount >= 3; // Core plus at least 3 electives
  });
  
  if (hasMultidisciplinaryOption) {
    reports.multidisciplinary.passed = true;
    reports.multidisciplinary.message = 'Excellent. Cohorts support flexible curricula spanning Major, Minor, Multidisciplinary, SEC, and VAC courses.';
  } else {
    reports.multidisciplinary.passed = false;
    reports.multidisciplinary.message = 'Incomplete. Curriculum for some cohorts lacks credit options outside their primary major stream.';
  }

  // 2. Common Slots (Parallel blocks alignment)
  // Check how many of the scheduled electives align with their designated common slots
  let alignedCount = 0;
  let totalElectives = 0;
  
  state.solver.sessions.forEach(sess => {
    if (sess.type !== 'MC') {
      totalElectives++;
      const gene = state.bestGenes[sess.id];
      const pref = NEP_PREFERRED_BLOCKS[sess.type];
      if (gene && pref) {
        const matchesDay = gene.day === pref.day;
        const matchesPeriods = pref.periods.includes(gene.period);
        if (matchesDay && matchesPeriods) alignedCount++;
      }
    }
  });
  
  const alignRatio = totalElectives > 0 ? (alignedCount / totalElectives) : 0;
  if (alignRatio >= 0.85) {
    reports.commonSlots.passed = true;
    reports.commonSlots.message = `High Sync rate (${(alignRatio*100).toFixed(0)}%). Parallel common blocks are synchronized college-wide to avoid elective overlaps.`;
  } else {
    reports.commonSlots.passed = false;
    reports.commonSlots.message = `Low Sync rate (${(alignRatio*100).toFixed(0)}%). Only ${alignedCount} of ${totalElectives} electives are scheduled in parallel blocks. Run AI solver longer.`;
  }

  // 3. Workload Balance
  // Check if any teacher workload exceeds limits
  const overloadedTeachers = state.teachers.filter(teacher => {
    let load = 0;
    state.solver.sessions.forEach(sess => {
      if (sess.teacherId === teacher.id) {
        load += sess.duration;
      }
    });
    return load > teacher.maxHours;
  });
  
  if (overloadedTeachers.length === 0) {
    reports.workload.passed = true;
    reports.workload.message = 'Success. All faculty workloads are distributed within their assigned capacities (max 16-24 hours).';
  } else {
    reports.workload.passed = false;
    reports.workload.message = `Alert: ${overloadedTeachers.length} teachers are overloaded. Adjust teacher specifications or credits in Setup Wizard.`;
  }

  // 4. No Clashes
  if (state.clashes.length === 0) {
    reports.noClashes.passed = true;
    reports.noClashes.message = 'Timetable has 0 hard clashes. Student groups, faculty members, and rooms have no overlapping conflicts.';
  } else {
    reports.noClashes.passed = false;
    reports.noClashes.message = `Timetable currently has ${state.clashes.length} hard conflicts. Double booking resolved incorrectly. Run solver again.`;
  }

  return reports;
}

function renderCreditDistributionBars() {
  const creditsByType = {};
  let totalCredits = 0;
  
  // Calculate credits for all courses scheduled
  state.courses.forEach(c => {
    creditsByType[c.type] = (creditsByType[c.type] || 0) + c.credits;
    totalCredits += c.credits;
  });
  
  if (totalCredits === 0) return '<div style="color: var(--text-dark);">No credit details available.</div>';
  
  return Object.keys(COURSE_TYPES).map(typeKey => {
    const credits = creditsByType[typeKey] || 0;
    const pct = ((credits / totalCredits) * 100).toFixed(0);
    const color = COURSE_TYPES[typeKey].color;
    
    return `
      <div>
        <div style="display: flex; justify-content: space-between; font-size: 0.8rem; margin-bottom: 0.35rem;">
          <span style="font-weight: 600;">${COURSE_TYPES[typeKey].name} (${typeKey})</span>
          <span style="color: var(--text-muted); font-weight: 500;">${credits} Credits (${pct}%)</span>
        </div>
        <div style="background-color: rgba(255,255,255,0.03); height: 6px; border-radius: 3px; overflow: hidden; border: 1px solid var(--border-light);">
          <div style="background-color: ${color}; width: ${pct}%; height: 100%; border-radius: 3px; box-shadow: 0 0 8px ${color}88;"></div>
        </div>
      </div>
    `;
  }).join('');
}
