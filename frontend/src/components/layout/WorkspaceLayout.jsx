import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TaskSidePeek from '../workspace/TaskSidePeek';
import CommandPaletteModal from '../workspace/CommandPaletteModal';
import CreatePageModal from '../workspace/CreatePageModal';
import ShortcutsModal from '../workspace/ShortcutsModal';
import BulkActionBar from '../workspace/BulkActionBar';
import ToastRegion from '../ui/ToastRegion';
import { fetchPages } from '../../store/slices/pagesSlice';
import { fetchTasks, logFocusSession } from '../../store/slices/tasksSlice';
import {
  addToast,
  clearSelectedTasks,
  setActiveViewMode,
  setCommandPaletteOpen,
  setShortcutsModalOpen,
  stopFocusTimer,
  tickFocusTimer,
  toggleSidebar,
} from '../../store/slices/uiSlice';

function isEditableTarget(target) {
  if (!target) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export default function WorkspaceLayout() {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const commandOpen = useSelector((s) => s.ui.commandPaletteOpen);
  const focusTimer = useSelector((s) => s.ui.focusTimer);
  const focusedTask = useSelector((s) =>
    focusTimer.taskId ? s.tasks.items.find((t) => t.id === focusTimer.taskId) : null
  );

  useEffect(() => {
    if (user) {
      dispatch(fetchPages());
      dispatch(fetchTasks());
    }
  }, [user, dispatch]);

  // Live 1-second Focus Timer ticker
  useEffect(() => {
    if (!focusTimer.taskId || !focusTimer.running) return undefined;
    const id = window.setInterval(() => {
      dispatch(tickFocusTimer());
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusTimer.taskId, focusTimer.running, dispatch]);

  // Auto-log when countdown hits 00:00
  useEffect(() => {
    if (!focusTimer.taskId || focusTimer.remainingSeconds > 0) return;
    const mins = Math.max(1, Math.round(focusTimer.totalSeconds / 60));
    const taskId = focusTimer.taskId;
    const mode = focusTimer.mode;
    const taskTitle = focusedTask?.title || 'your task';
    dispatch(stopFocusTimer());

    if (mode === 'focus') {
      dispatch(logFocusSession({ taskId, minutes: mins, markDone: false }));
      dispatch(
        addToast({
          message: `Focus block complete! Logged ${mins}m on "${taskTitle}".`,
        })
      );
    } else {
      dispatch(addToast({ message: 'Break finished — ready for your next focus sprint.' }));
    }
  }, [
    focusTimer.taskId,
    focusTimer.remainingSeconds,
    focusTimer.totalSeconds,
    focusTimer.mode,
    focusedTask?.title,
    dispatch,
  ]);

  // Power-user keyboard shortcuts (faster than Notion)
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        dispatch(setCommandPaletteOpen(!commandOpen));
        return;
      }

      if (e.key === 'Escape') {
        dispatch(clearSelectedTasks());
        return;
      }

      if (isEditableTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '?') {
        e.preventDefault();
        dispatch(setShortcutsModalOpen(true));
      } else if (e.key.toLowerCase() === 'b') {
        e.preventDefault();
        dispatch(toggleSidebar());
      } else if (e.key === '1') {
        dispatch(setActiveViewMode('list'));
      } else if (e.key === '2') {
        dispatch(setActiveViewMode('board'));
      } else if (e.key === '3') {
        dispatch(setActiveViewMode('week'));
      } else if (e.key === '4') {
        dispatch(setActiveViewMode('table'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dispatch, commandOpen]);

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-shell text-ink">
      <a href="#workspace-main" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <Sidebar />

      {/* Elevated Workspace Canvas Sheet */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden lg:py-2 lg:pr-2">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-canvas lg:rounded-[14px] lg:border lg:border-hairline lg:shadow-[var(--shadow-sheet)]">
          <Outlet />
        </div>
      </div>

      <BulkActionBar />
      <TaskSidePeek />
      <CommandPaletteModal />
      <CreatePageModal />
      <ShortcutsModal />
      <ToastRegion />
    </div>
  );
}
