import { createSlice, nanoid } from '@reduxjs/toolkit';
import { applyThemePreference, getStoredTheme } from '../../lib/theme';

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    sidebarCollapsed: false,
    mobileSidebarOpen: false,
    activeViewMode: 'list', // 'list' | 'board' | 'week' | 'table'
    selectedTaskId: null,
    selectedTaskIds: [],
    commandPaletteOpen: false,
    createPageModalOpen: false,
    shortcutsModalOpen: false,
    theme: getStoredTheme(), // 'system' | 'light' | 'dark'
    focusTimer: {
      taskId: null,
      mode: 'focus', // 'focus' | 'break'
      totalSeconds: 25 * 60,
      remainingSeconds: 25 * 60,
      running: false,
    },
    toasts: [],
  },
  reducers: {
    toggleSidebar(state) {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },
    setSidebarCollapsed(state, action) {
      state.sidebarCollapsed = action.payload;
    },
    setMobileSidebarOpen(state, action) {
      state.mobileSidebarOpen = action.payload;
    },
    setActiveViewMode(state, action) {
      state.activeViewMode = action.payload;
    },
    openTaskDrawer(state, action) {
      state.selectedTaskId = action.payload;
    },
    closeTaskDrawer(state) {
      state.selectedTaskId = null;
    },
    toggleSelectTask(state, action) {
      const id = action.payload;
      if (state.selectedTaskIds.includes(id)) {
        state.selectedTaskIds = state.selectedTaskIds.filter((item) => item !== id);
      } else {
        state.selectedTaskIds.push(id);
      }
    },
    clearSelectedTasks(state) {
      state.selectedTaskIds = [];
    },
    setCommandPaletteOpen(state, action) {
      state.commandPaletteOpen = action.payload;
    },
    setCreatePageModalOpen(state, action) {
      state.createPageModalOpen = action.payload;
    },
    setShortcutsModalOpen(state, action) {
      state.shortcutsModalOpen = action.payload;
    },
    setTheme(state, action) {
      state.theme = applyThemePreference(action.payload);
    },
    syncThemeFromStorage(state, action) {
      state.theme = action.payload;
    },
    startFocusTimer(state, action) {
      const { taskId, minutes = 25 } = action.payload;
      const secs = Math.max(60, Math.round(minutes) * 60);
      state.focusTimer = {
        taskId,
        mode: 'focus',
        totalSeconds: secs,
        remainingSeconds: secs,
        running: true,
      };
    },
    toggleFocusTimer(state) {
      if (state.focusTimer.taskId) {
        state.focusTimer.running = !state.focusTimer.running;
      }
    },
    tickFocusTimer(state) {
      if (state.focusTimer.running && state.focusTimer.remainingSeconds > 0) {
        state.focusTimer.remainingSeconds -= 1;
      }
    },
    switchFocusMode(state, action) {
      const mode = action.payload;
      const secs = mode === 'break' ? 5 * 60 : 25 * 60;
      state.focusTimer.mode = mode;
      state.focusTimer.totalSeconds = secs;
      state.focusTimer.remainingSeconds = secs;
      state.focusTimer.running = true;
    },
    stopFocusTimer(state) {
      state.focusTimer = {
        taskId: null,
        mode: 'focus',
        totalSeconds: 25 * 60,
        remainingSeconds: 25 * 60,
        running: false,
      };
    },
    addToast: {
      reducer(state, action) {
        state.toasts.push(action.payload);
        if (state.toasts.length > 4) state.toasts.shift();
      },
      prepare({
        message,
        tone = 'neutral',
        actionLabel = null,
        actionUrl = null,
        undoTaskId = null,
      }) {
        return {
          payload: {
            id: nanoid(),
            message,
            tone,
            actionLabel,
            actionUrl,
            undoTaskId,
          },
        };
      },
    },
    removeToast(state, action) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
  },
});

export const {
  toggleSidebar,
  setSidebarCollapsed,
  setMobileSidebarOpen,
  setActiveViewMode,
  openTaskDrawer,
  closeTaskDrawer,
  toggleSelectTask,
  clearSelectedTasks,
  setCommandPaletteOpen,
  setCreatePageModalOpen,
  setShortcutsModalOpen,
  setTheme,
  syncThemeFromStorage,
  startFocusTimer,
  toggleFocusTimer,
  tickFocusTimer,
  switchFocusMode,
  stopFocusTimer,
  addToast,
  removeToast,
} = uiSlice.actions;

export default uiSlice.reducer;
