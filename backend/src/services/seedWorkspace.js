import { User } from '../models/User.js';
import { Page } from '../models/Page.js';
import { Task } from '../models/Task.js';

function daysFromToday(offsetDays) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  return d;
}

export async function seedStarterWorkspace(userId) {
  const pages = await Page.insertMany([
    {
      user: userId,
      title: 'Personal Focus',
      icon: '🌿',
      accentColor: 'emerald',
      cover: null,
      description: 'Daily intentions, personal errands, and calm routines.',
      isFavorite: true,
      defaultView: 'list',
      order: 0,
    },
    {
      user: userId,
      title: 'Product Sprint',
      icon: '⚡',
      accentColor: 'indigo',
      cover: null,
      description: 'Active deliverables, UI polish, and shipping milestones.',
      isFavorite: true,
      defaultView: 'board',
      order: 1,
    },
    {
      user: userId,
      title: 'Weekly Plan',
      icon: '🗓️',
      accentColor: 'sky',
      cover: null,
      description: 'Timeboxed deep-work schedule across the week.',
      isFavorite: false,
      defaultView: 'week',
      order: 2,
    },
  ]);

  const [personal, sprint, weekly] = pages;

  await Task.insertMany([
    {
      user: userId,
      page: personal._id,
      title: 'Plan top 3 outcomes for today',
      icon: '🎯',
      notes:
        'Keep the day sharp and achievable:\n\n1. Finish one high-leverage task before noon\n2. Clear Inbox quick captures\n3. Log at least one 25-minute Focus session',
      status: 'in_progress',
      priority: 'high',
      dueDate: daysFromToday(0),
      estimateMinutes: 25,
      timeSpentMinutes: 15,
      tags: ['focus', 'daily'],
      isFavorite: true,
      order: 0,
      subtasks: [
        { title: 'Pick today’s #1 non-negotiable task', completed: true },
        { title: 'Reschedule overdue items cleanly', completed: false },
        { title: 'Run a 25m Focus timer block', completed: false },
      ],
    },
    {
      user: userId,
      page: sprint._id,
      title: 'Ship redesigned responsive workspace UI',
      icon: '✨',
      notes:
        'Verify quick capture parsing (`!high @today #ui ~30m`), inline subtask toggles, bulk action dock, and Week Planner drag-and-drop.',
      status: 'in_progress',
      priority: 'urgent',
      dueDate: daysFromToday(0),
      estimateMinutes: 45,
      timeSpentMinutes: 20,
      tags: ['design', 'frontend'],
      isFavorite: true,
      order: 0,
      subtasks: [
        { title: 'Test natural-language quick capture chips', completed: true },
        { title: 'Drag a task across days in Week Planner', completed: false },
        { title: 'Try multi-select bulk actions', completed: false },
      ],
    },
    {
      user: userId,
      page: sprint._id,
      title: 'Review API error handling & Nodemailer previews',
      icon: '✉️',
      notes:
        'Click "Remind" on any task or "Send Digest" in the sidebar to test formatted Nodemailer emails.',
      status: 'todo',
      priority: 'medium',
      dueDate: daysFromToday(-1),
      estimateMinutes: 20,
      tags: ['backend', 'email'],
      order: 1,
      subtasks: [
        { title: 'Send a single-task reminder email', completed: false },
        { title: 'Inspect the Ethereal HTML email preview', completed: false },
      ],
    },
    {
      user: userId,
      page: personal._id,
      title: 'Morning 20-minute stretch & coffee',
      icon: '☀️',
      notes: 'Done before opening messages.',
      status: 'done',
      priority: 'low',
      dueDate: daysFromToday(0),
      estimateMinutes: 20,
      timeSpentMinutes: 20,
      completedAt: new Date(),
      tags: ['health'],
      order: 2,
      subtasks: [],
    },
    {
      user: userId,
      page: weekly._id,
      title: 'Prepare sprint demo walkthrough notes',
      icon: '📝',
      notes: 'Outline key wins, metrics, and next week priorities.',
      status: 'todo',
      priority: 'high',
      dueDate: daysFromToday(1),
      estimateMinutes: 30,
      tags: ['work', 'planning'],
      order: 0,
      subtasks: [],
    },
    {
      user: userId,
      page: weekly._id,
      title: 'Deep-work architecture reading session',
      icon: '📖',
      notes: '60 minutes uninterrupted with notifications muted.',
      status: 'todo',
      priority: 'medium',
      dueDate: daysFromToday(2),
      estimateMinutes: 60,
      tags: ['learning'],
      order: 1,
      subtasks: [],
    },
    {
      user: userId,
      page: sprint._id,
      title: 'Connect production MongoDB Atlas URI',
      icon: '🗄️',
      notes: 'Local persistent storage is already active out-of-the-box; swap MONGO_URI in backend/.env when deploying.',
      status: 'todo',
      priority: 'low',
      dueDate: daysFromToday(3),
      estimateMinutes: 15,
      tags: ['devops'],
      order: 2,
      subtasks: [],
    },
    {
      user: userId,
      page: null,
      title: 'Quick capture: buy coffee beans & desk notebook',
      icon: '📥',
      notes: 'Sitting in Inbox — drag onto a day in Week view or move into Personal Focus.',
      status: 'todo',
      priority: 'low',
      dueDate: daysFromToday(0),
      estimateMinutes: 15,
      tags: ['errands'],
      order: 0,
      subtasks: [
        { title: 'Whole-bean medium roast', completed: false },
        { title: 'Dot-grid A5 notebook', completed: false },
      ],
    },
  ]);

  return pages;
}

export async function ensureDemoAccount() {
  const email = 'demo@notionbd.app';
  const existing = await User.findOne({ email });
  if (existing) return existing;

  const demoUser = await User.create({
    name: 'Demo User',
    email,
    password: 'password123',
    avatarColor: '#4F46E5',
    isVerified: true,
  });

  await seedStarterWorkspace(demoUser._id);
  console.log('[Seed] Demo workspace ready (demo@notionbd.app / password123)');
  return demoUser;
}
