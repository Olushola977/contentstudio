/* The QA Track course outline, from the track map in "QA Track — Restructured Lessons" (Claude Doc). */

export interface OutlineLesson { number: string; title: string; week: string }
export interface OutlineModule { n: number; name: string; lessons: OutlineLesson[] }

export const COURSE_NAME = 'QA Track';

const L = (number: string, title: string, week: string): OutlineLesson => ({ number, title, week });

export const OUTLINE: OutlineModule[] = [
  { n: 0, name: 'Onboarding', lessons: [L('0.1', 'Set Up Your Testing Workstation (Windows and Mac)', '1'), L('0.2', 'AI Assistants for Testers', '1')] },
  { n: 1, name: 'Foundations', lessons: [
    L('1.1', 'What Is Software Testing?', '1'), L('1.2', 'The Seven Testing Principles', '1'), L('1.3', 'SDLC, STLC and Development Models', '2'),
    L('1.4', 'Test Levels and Test Types', '2'), L('1.5', 'Manual and Automated Testing', '2'),
  ] },
  { n: 2, name: 'From Requirements to Tests', lessons: [
    L('2.1', 'Requirement Analysis and Test Scenarios', '3'), L('2.2', 'Test Design Techniques', '3'), L('2.3', 'Writing Test Cases', '4'),
    L('2.4', 'Requirements Traceability Matrix', '4'), L('2.5', 'AI-Assisted Test Design', '4'),
  ] },
  { n: 3, name: 'Test Management', lessons: [L('3.1', 'The Test Plan', '5'), L('3.2', 'Test Execution and Test Environments', '5'), L('3.3', 'Defect Management', '6'), L('3.4', 'Test Reporting', '6')] },
  { n: 4, name: 'Agile QA', lessons: [L('4.1', 'Agile and Scrum for Testers', '6'), L('4.2', 'User Stories, Acceptance Criteria and BDD', '7')] },
  { n: 5, name: 'Database Testing', lessons: [
    L('5.1', 'Install PostgreSQL and pgAdmin (Windows and Mac)', '7'), L('5.2', 'SQL Fundamentals', '7'),
    L('5.3', 'SQL for Testers: Joins, Aggregates and Data Checks', '8'), L('5.4', 'Database Testing in Practice', '8'),
  ] },
  { n: 6, name: 'API Testing', lessons: [L('6.1', 'How the Web and HTTP Work', '9'), L('6.2', 'API Testing with Postman', '9'), L('6.3', 'Postman Scripts, Environments, Collections and the CLI', '9–10')] },
  { n: 7, name: 'JavaScript for Testers', lessons: [L('7.1', 'JavaScript Fundamentals for Testers', '10'), L('7.2', 'Functions, Arrays and Objects', '10'), L('7.3', 'Asynchronous JavaScript', '10')] },
  { n: 8, name: 'Cypress', lessons: [
    L('8.1', 'Cypress Setup and Your First Test', '11'), L('8.2', 'Selectors, Commands and Assertions', '11'),
    L('8.3', 'Network Control, Fixtures and Reusable Code', '11–12'), L('8.4', 'Git Workflow and Running Cypress in CI', '12'),
  ] },
  { n: 9, name: 'Testing AI-Powered Products', lessons: [L('9.1', 'Testing AI-Powered Features', '12')] },
  { n: 10, name: 'Capstone', lessons: [L('10.1', 'Capstone Project: ParaBank', '12–13')] },
];
