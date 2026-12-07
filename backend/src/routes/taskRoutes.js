import { Router } from 'express';
import {
  addSubtask,
  bulkUpdateTasks,
  createTask,
  deleteSubtask,
  deleteTaskPermanently,
  duplicateTask,
  emptyTrash,
  getTask,
  listTasks,
  logFocusSession,
  reorderTasks,
  restoreTask,
  sendDailyDigest,
  sendTaskReminder,
  trashTask,
  updateSubtask,
  updateTask,
} from '../controllers/taskController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', listTasks);
router.post('/', createTask);
router.patch('/reorder', reorderTasks);
router.patch('/bulk', bulkUpdateTasks);
router.post('/digest', sendDailyDigest);
router.delete('/trash/empty', emptyTrash);

router.get('/:id', getTask);
router.patch('/:id', updateTask);
router.delete('/:id', deleteTaskPermanently);
router.post('/:id/duplicate', duplicateTask);
router.post('/:id/focus-session', logFocusSession);
router.patch('/:id/trash', trashTask);
router.patch('/:id/restore', restoreTask);
router.post('/:id/remind', sendTaskReminder);

router.post('/:id/subtasks', addSubtask);
router.patch('/:id/subtasks/:subId', updateSubtask);
router.delete('/:id/subtasks/:subId', deleteSubtask);

export default router;
