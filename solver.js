/**
 * AI Genetic Algorithm Solver for NEP 2020 Multidisciplinary Timetabling
 */

import { COURSE_TYPES, NEP_PREFERRED_BLOCKS } from './sampleData.js';

// Generates all class sessions that need to be scheduled
export function generateSessions(courses, teachers, teacherSpecs, studentGroups) {
  const sessions = [];
  let sessionIdCounter = 1;

  // 1. Group-specific Major Core (MC) courses
  studentGroups.forEach(group => {
    group.courses.forEach(courseId => {
      const course = courses.find(c => c.id === courseId);
      if (!course) return;

      // Major Cores are group-specific
      if (course.type === 'MC') {
        const qualifiedTeachers = Object.keys(teacherSpecs).filter(tId => 
          teacherSpecs[tId].includes(course.id) && teachers.find(t => t.id === tId)?.deptId === group.deptId
        );
        const teacherId = qualifiedTeachers[0] || Object.keys(teacherSpecs).find(tId => teacherSpecs[tId].includes(course.id)) || null;

        const creditCount = course.credits;
        const duration = course.duration; // 1 for theory, 2 for lab
        
        // Determine number of meets
        let meetsCount = creditCount;
        if (duration === 2) {
          meetsCount = Math.ceil(creditCount / 2); // E.g., 2 credits = 1 meet of 2 periods
        }

        for (let i = 0; i < meetsCount; i++) {
          sessions.push({
            id: `SESS-${sessionIdCounter++}`,
            courseId: course.id,
            courseName: course.name,
            courseCode: course.code,
            type: course.type,
            studentGroupIds: [group.id],
            studentGroupNames: [group.name],
            totalStudents: group.size,
            teacherId: teacherId,
            duration: duration,
            roomType: duration === 2 ? 'lab' : 'theory',
            sessionIndex: i + 1
          });
        }
      }
    });
  });

  // 2. Shared Elective courses (ME, MDC, AEC, SEC, VAC)
  // These are scheduled once for the entire college, and student groups join them.
  const electiveCourses = courses.filter(c => c.type !== 'MC');
  
  electiveCourses.forEach(course => {
    // Find all student groups that take this course
    const attendingGroups = studentGroups.filter(g => g.courses.includes(course.id));
    if (attendingGroups.length === 0) return;

    // Find qualified teachers
    const qualifiedTeachers = Object.keys(teacherSpecs).filter(tId => teacherSpecs[tId].includes(course.id));
    const teacherId = qualifiedTeachers[0] || null;

    const creditCount = course.credits;
    const duration = course.duration;
    
    let meetsCount = creditCount;
    if (duration === 2) {
      meetsCount = Math.ceil(creditCount / 2);
    }

    const totalStudents = attendingGroups.reduce((sum, g) => sum + g.size, 0);

    for (let i = 0; i < meetsCount; i++) {
      sessions.push({
        id: `SESS-${sessionIdCounter++}`,
        courseId: course.id,
        courseName: course.name,
        courseCode: course.code,
        type: course.type,
        studentGroupIds: attendingGroups.map(g => g.id),
        studentGroupNames: attendingGroups.map(g => g.name),
        totalStudents: totalStudents,
        teacherId: teacherId,
        duration: duration,
        roomType: duration === 2 ? 'lab' : 'theory',
        sessionIndex: i + 1
      });
    }
  });

  return sessions;
}

export class TimetableSolver {
  constructor(config) {
    this.courses = config.courses;
    this.teachers = config.teachers;
    this.teacherSpecs = config.teacherSpecs;
    this.rooms = config.rooms;
    this.studentGroups = config.studentGroups;
    this.days = config.days; // E.g., ['Monday', 'Tuesday', ...] (length 5)
    this.slots = config.slots; // E.g., [{id: 1, label: 'Period 1'}, ...] (length 6)

    this.sessions = generateSessions(this.courses, this.teachers, this.teacherSpecs, this.studentGroups);

    // Genetic Algorithm parameters
    this.populationSize = 60;
    this.mutationRate = 0.15;
    this.crossoverRate = 0.85;
    this.elitismCount = 5;

    this.population = [];
    this.generation = 0;
    this.history = []; // tracks fitness over time
    this.isRunning = false;
  }

  // Generate a random valid gene for a session
  getRandomGene(session) {
    const day = Math.floor(Math.random() * this.days.length) + 1; // 1 to 5
    let period;
    
    if (session.duration === 2) {
      // Must not start at Period 4 (which wraps to lunch) or Period 6 (exceeds day length)
      const validPeriods = this.slots.filter(s => s.id !== 4 && s.id !== 6).map(s => s.id);
      period = validPeriods[Math.floor(Math.random() * validPeriods.length)];
    } else {
      period = Math.floor(Math.random() * this.slots.length) + 1; // 1 to 6
    }

    // Filter rooms by type (lab for labs, theory for theory)
    const validRooms = this.rooms.filter(r => {
      if (session.roomType === 'lab') return r.type === 'lab';
      return r.type === 'theory' || r.type === 'seminar';
    });
    
    const room = validRooms[Math.floor(Math.random() * validRooms.length)];
    
    return {
      day,
      period,
      roomId: room ? room.id : null
    };
  }

  // Create an initial random timetable chromosome
  createChromosome() {
    const genes = {};
    this.sessions.forEach(session => {
      genes[session.id] = this.getRandomGene(session);
    });
    return genes;
  }

  // Initialize the first population
  initPopulation() {
    this.population = [];
    for (let i = 0; i < this.populationSize; i++) {
      const genes = this.createChromosome();
      const fitnessDetails = this.evaluateFitness(genes);
      this.population.push({
        genes,
        fitness: fitnessDetails.fitness,
        clashes: fitnessDetails.clashes,
        warnings: fitnessDetails.warnings
      });
    }
    this.sortPopulation();
    this.generation = 0;
    this.history = [{ generation: 0, fitness: this.population[0].fitness, clashes: this.population[0].clashes.length }];
  }

  sortPopulation() {
    this.population.sort((a, b) => b.fitness - a.fitness); // Descending fitness (higher is better)
  }

  // Evaluate fitness and return detailed breakdown of clashes and warnings
  evaluateFitness(genes) {
    let fitness = 10000; // Base score
    const clashes = []; // Hard conflicts (Weight: -1000)
    const warnings = []; // Soft warnings / NEP alerts (Weight: -10)

    // Helper arrays to detect overlaps
    // Key format: 'day-period-entityId'
    const teacherOccupations = new Map();
    const roomOccupations = new Map();
    const studentOccupations = new Map();

    const getOccupiedSlots = (gene, duration) => {
      const occupied = [];
      for (let d = 0; d < duration; d++) {
        occupied.push(gene.period + d);
      }
      return occupied;
    };

    // Calculate teacher loads for soft constraint check
    const teacherLoads = {};
    this.teachers.forEach(t => teacherLoads[t.id] = 0);

    // 1. Process all genes and record reservations
    for (const session of this.sessions) {
      const gene = genes[session.id];
      if (!gene || !gene.roomId) continue;

      const periods = getOccupiedSlots(gene, session.duration);
      const room = this.rooms.find(r => r.id === gene.roomId);

      // A. Track teacher load
      if (session.teacherId) {
        teacherLoads[session.teacherId] += session.duration;
      }

      // B. Room Capacity Hard Constraint
      if (room && session.totalStudents > room.capacity) {
        clashes.push({
          type: 'ROOM_CAPACITY',
          sessionId: session.id,
          sessionName: session.courseName,
          message: `Course '${session.courseName}' size (${session.totalStudents}) exceeds room '${room.name}' capacity (${room.capacity}).`,
          penalty: 1000
        });
        fitness -= 1000;
      }

      // C. Room Type Hard Constraint
      if (room && session.roomType === 'lab' && room.type !== 'lab') {
        clashes.push({
          type: 'ROOM_TYPE_MISMATCH',
          sessionId: session.id,
          sessionName: session.courseName,
          message: `Lab course '${session.courseName}' scheduled in non-lab room '${room.name}'.`,
          penalty: 1000
        });
        fitness -= 1000;
      }

      // D. NEP Parallel Session Block Soft Constraint
      // Encourages electives (ME, MDC, AEC, SEC, VAC) to align with NEP slots
      const nepPref = NEP_PREFERRED_BLOCKS[session.type];
      if (nepPref) {
        const matchesDay = gene.day === nepPref.day;
        const matchesPeriod = periods.every(p => nepPref.periods.includes(p));
        if (!matchesDay || !matchesPeriod) {
          warnings.push({
            type: 'NEP_BLOCK_MISALIGNMENT',
            sessionId: session.id,
            sessionName: session.courseName,
            message: `NEP Elective '${session.courseName}' (${session.type}) is scheduled outside its common block (Day ${nepPref.day}, Period ${nepPref.periods.join('-')}).`,
            penalty: 10
          });
          fitness -= 10;
        }
      }

      // E. Check for timeline overlaps (clashes)
      periods.forEach(p => {
        const timeKey = `${gene.day}-${p}`;

        // Teacher overlap check
        if (session.teacherId) {
          const teacherKey = `${timeKey}-${session.teacherId}`;
          if (teacherOccupations.has(teacherKey)) {
            const conflict = teacherOccupations.get(teacherKey);
            clashes.push({
              type: 'TEACHER_CLASH',
              sessionId: session.id,
              sessionName: session.courseName,
              conflictSessionId: conflict.id,
              conflictSessionName: conflict.courseName,
              message: `Teacher ${this.teachers.find(t => t.id === session.teacherId)?.name} is double-booked for '${session.courseName}' and '${conflict.courseName}' on Day ${gene.day}, Period ${p}.`,
              penalty: 1000
            });
            fitness -= 1000;
          } else {
            teacherOccupations.set(teacherKey, session);
          }
        }

        // Room overlap check
        const roomKey = `${timeKey}-${gene.roomId}`;
        if (roomOccupations.has(roomKey)) {
          const conflict = roomOccupations.get(roomKey);
          clashes.push({
            type: 'ROOM_CLASH',
            sessionId: session.id,
            sessionName: session.courseName,
            conflictSessionId: conflict.id,
            conflictSessionName: conflict.courseName,
            message: `Room ${room?.name} is double-booked for '${session.courseName}' and '${conflict.courseName}' on Day ${gene.day}, Period ${p}.`,
            penalty: 1000
          });
          fitness -= 1000;
        } else {
          roomOccupations.set(roomKey, session);
        }

        // Student Group overlap check
        session.studentGroupIds.forEach(gId => {
          const groupKey = `${timeKey}-${gId}`;
          if (studentOccupations.has(groupKey)) {
            const conflict = studentOccupations.get(groupKey);
            // Ignore if both sessions are actually the same course scheduled in parallel (like two student groups taking the same shared elective)
            if (conflict.courseId !== session.courseId) {
              clashes.push({
                type: 'STUDENT_CLASH',
                sessionId: session.id,
                sessionName: session.courseName,
                conflictSessionId: conflict.id,
                conflictSessionName: conflict.courseName,
                message: `Student group '${this.studentGroups.find(g => g.id === gId)?.name}' has overlapping classes '${session.courseName}' and '${conflict.conflictCourse || conflict.courseName}' on Day ${gene.day}, Period ${p}.`,
                penalty: 1000
              });
              fitness -= 1000;
            }
          } else {
            studentOccupations.set(groupKey, { id: session.id, courseId: session.courseId, courseName: session.courseName });
          }
        });
      });
    }

    // 2. Soft constraint checks (Teacher load limits, scheduling gaps)
    // Teacher capacity exceeded warning
    this.teachers.forEach(t => {
      const load = teacherLoads[t.id] || 0;
      if (load > t.maxHours) {
        warnings.push({
          type: 'TEACHER_OVERLOAD',
          teacherId: t.id,
          message: `Faculty ${t.name} is scheduled for ${load} hours, exceeding their workload limit of ${t.maxHours} hours.`,
          penalty: 15
        });
        fitness -= 15;
      }
    });

    // Student Group gaps check (Minimize empty periods in the middle of the day)
    this.studentGroups.forEach(group => {
      for (let day = 1; day <= this.days.length; day++) {
        // Collect periods where this group is busy
        const busyPeriods = [];
        this.sessions.forEach(sess => {
          if (sess.studentGroupIds.includes(group.id)) {
            const gene = genes[sess.id];
            if (gene && gene.day === day) {
              for (let p = 0; p < sess.duration; p++) {
                busyPeriods.push(gene.period + p);
              }
            }
          }
        });

        if (busyPeriods.length > 1) {
          busyPeriods.sort((a, b) => a - b);
          const min = busyPeriods[0];
          const max = busyPeriods[busyPeriods.length - 1];
          // Check for empty slots in between
          for (let p = min + 1; p < max; p++) {
            if (!busyPeriods.includes(p)) {
              warnings.push({
                type: 'STUDENT_GAP',
                message: `Student group '${group.name}' has a gap on Day ${day} at Period ${p}.`,
                penalty: 5
              });
              fitness -= 5;
            }
          }
        }
      }
    });

    return {
      fitness: Math.max(0, fitness), // Avoid negative fitness
      clashes,
      warnings
    };
  }

  // Tournament selection
  selectParent() {
    const tournamentSize = 5;
    let best = null;
    for (let i = 0; i < tournamentSize; i++) {
      const ind = this.population[Math.floor(Math.random() * this.population.length)];
      if (best === null || ind.fitness > best.fitness) {
        best = ind;
      }
    }
    return best;
  }

  // Standard crossover (Uniform crossover)
  crossover(parentA, parentB) {
    const childGenes = {};
    this.sessions.forEach(session => {
      if (Math.random() < 0.5) {
        childGenes[session.id] = { ...parentA.genes[session.id] };
      } else {
        childGenes[session.id] = { ...parentB.genes[session.id] };
      }
    });
    return childGenes;
  }

  // Mutation: randomly change the room/slot of a session
  mutate(genes) {
    this.sessions.forEach(session => {
      if (Math.random() < this.mutationRate) {
        genes[session.id] = this.getRandomGene(session);
      }
    });
  }

  // Run a single generation
  step() {
    if (!this.isRunning) return;

    const nextPopulation = [];

    // Apply Elitism
    for (let i = 0; i < this.elitismCount; i++) {
      nextPopulation.push({ ...this.population[i] });
    }

    // Generate remaining population
    while (nextPopulation.length < this.populationSize) {
      const parentA = this.selectParent();
      const parentB = this.selectParent();

      let childGenes;
      if (Math.random() < this.crossoverRate) {
        childGenes = this.crossover(parentA, parentB);
      } else {
        childGenes = { ...parentA.genes };
      }

      this.mutate(childGenes);

      const evaluation = this.evaluateFitness(childGenes);

      nextPopulation.push({
        genes: childGenes,
        fitness: evaluation.fitness,
        clashes: evaluation.clashes,
        warnings: evaluation.warnings
      });
    }

    this.population = nextPopulation;
    this.sortPopulation();
    this.generation++;

    // Record history
    const bestInd = this.population[0];
    this.history.push({
      generation: this.generation,
      fitness: bestInd.fitness,
      clashes: bestInd.clashes.length
    });

    // Limit history length
    if (this.history.length > 100) {
      this.history.shift();
    }
  }

  // Asynchronous solver run loop using requestAnimationFrame
  start(onStepCallback, onCompleteCallback) {
    this.isRunning = true;
    
    const runLoop = () => {
      if (!this.isRunning) return;

      this.step();
      
      const best = this.population[0];
      const isPerfect = best.clashes.length === 0;
      
      // Stop condition: perfect solution (0 clashes) or max generations reached (e.g. 500)
      if (isPerfect || this.generation >= 400) {
        this.isRunning = false;
        onStepCallback(this.generation, best, this.history);
        onCompleteCallback(best);
      } else {
        onStepCallback(this.generation, best, this.history);
        // Queue next step
        requestAnimationFrame(runLoop);
      }
    };

    requestAnimationFrame(runLoop);
  }

  stop() {
    this.isRunning = false;
  }
}
