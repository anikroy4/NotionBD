import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { api, getApiError } from '../../lib/api';
import { logoutUser } from './authSlice';
import { deletePage } from './pagesSlice';

export const fetchTasks = createAsyncThunk(
  'tasks/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/tasks', { params: { includeTrashed: 'true' } });
      return data.tasks;
    } catch (err) {
      return rejectWithValue(getApiError(err, 'Failed to load tasks'));
    }
  }
);

export const createTask = createAsyncThunk(
  'tasks/create',
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/tasks', payload);
      return data.task;
    } catch (err) {
      return rejectWithValue(getApiError(err, 'Failed to create task'));
    }
  }
);

export const updateTask = createAsyncThunk(
  'tasks/update',
  async ({ id, changes }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/tasks/${id}`, changes);
      return data.task;
    } catch (err) {
      return rejectWithValue(getApiError(err, 'Failed to update task'));
    }
  }
);

export const bulkUpdateTasks = createAsyncThunk(
  'tasks/bulkUpdate',
  async ({ ids, changes }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch('/tasks/bulk', { ids, changes });
      return data.tasks;
    } catch (err) {
      return rejectWithValue(getApiError(err, 'Failed to update selected tasks'));
    }
  }
);

export const duplicateTask = createAsyncThunk(
  'tasks/duplicate',
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await api.post(`/tasks/${id}/duplicate`);
      return data.task;
    } catch (err) {
      return rejectWithValue(getApiError(err, 'Failed to duplicate task'));
    }
  }
);

export const logFocusSession = createAsyncThunk(
  'tasks/logFocusSession',
  async ({ taskId, minutes, markDone = false }, { rejectWithValue }) => {
    try {
      const { data } = await api.post(`/tasks/${taskId}/focus-session`, { minutes, markDone });
      return data;
    } catch (err) {
      return rejectWithValue(getApiError(err, 'Failed to save focus session'));
    }
  }
);

export const reorderTasks = createAsyncThunk(
  'tasks/reorder',
  async (items, { rejectWithValue }) => {
    try {
      await api.patch('/tasks/reorder', { items });
      return items;
    } catch (err) {
      return rejectWithValue(getApiError(err, 'Failed to reorder tasks'));
    }
  }
);

export const addSubtask = createAsyncThunk(
  'tasks/addSubtask',
  async ({ taskId, title }, { rejectWithValue }) => {
    try {
      const { data } = await api.post(`/tasks/${taskId}/subtasks`, { title });
      return data.task;
    } catch (err) {
      return rejectWithValue(getApiError(err, 'Failed to add subtask'));
    }
  }
);

export const updateSubtask = createAsyncThunk(
  'tasks/updateSubtask',
  async ({ taskId, subId, changes }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/tasks/${taskId}/subtasks/${subId}`, changes);
      return data.task;
    } catch (err) {
      return rejectWithValue(getApiError(err, 'Failed to update subtask'));
    }
  }
);

export const deleteSubtask = createAsyncThunk(
  'tasks/deleteSubtask',
  async ({ taskId, subId }, { rejectWithValue }) => {
    try {
      const { data } = await api.delete(`/tasks/${taskId}/subtasks/${subId}`);
      return data.task;
    } catch (err) {
      return rejectWithValue(getApiError(err, 'Failed to delete subtask'));
    }
  }
);

export const trashTask = createAsyncThunk(
  'tasks/trash',
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/tasks/${id}/trash`);
      return data.task;
    } catch (err) {
      return rejectWithValue(getApiError(err, 'Failed to move task to trash'));
    }
  }
);

export const restoreTask = createAsyncThunk(
  'tasks/restore',
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/tasks/${id}/restore`);
      return data.task;
    } catch (err) {
      return rejectWithValue(getApiError(err, 'Failed to restore task'));
    }
  }
);

export const deleteTaskPermanently = createAsyncThunk(
  'tasks/deletePermanently',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/tasks/${id}`);
      return id;
    } catch (err) {
      return rejectWithValue(getApiError(err, 'Failed to delete task'));
    }
  }
);

export const emptyTrash = createAsyncThunk(
  'tasks/emptyTrash',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.delete('/tasks/trash/empty');
      return data;
    } catch (err) {
      return rejectWithValue(getApiError(err, 'Failed to empty trash'));
    }
  }
);

export const sendTaskReminder = createAsyncThunk(
  'tasks/sendReminder',
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await api.post(`/tasks/${id}/remind`);
      return data;
    } catch (err) {
      return rejectWithValue(getApiError(err, 'Failed to send reminder email'));
    }
  }
);

export const sendDailyDigest = createAsyncThunk(
  'tasks/sendDigest',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/tasks/digest');
      return data;
    } catch (err) {
      return rejectWithValue(getApiError(err, 'Failed to send daily digest'));
    }
  }
);

const replaceTask = (state, updated) => {
  const idx = state.items.findIndex((t) => t.id === updated.id);
  if (idx !== -1) state.items[idx] = updated;
  else state.items.unshift(updated);
};

const tasksSlice = createSlice({
  name: 'tasks',
  initialState: {
    items: [],
    loading: false,
    error: null,
  },
  reducers: {
    optimisticUpdateTask(state, action) {
      const { id, changes } = action.payload;
      const task = state.items.find((t) => t.id === id);
      if (task) Object.assign(task, changes);
    },
    optimisticBulkUpdate(state, action) {
      const { ids, changes } = action.payload;
      const idSet = new Set(ids);
      for (const task of state.items) {
        if (idSet.has(task.id)) Object.assign(task, changes);
      }
    },
    optimisticReorderTasks(state, action) {
      for (const patch of action.payload) {
        const task = state.items.find((t) => t.id === patch.id);
        if (task) {
          task.order = patch.order;
          if (patch.status) task.status = patch.status;
        }
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTasks.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTasks.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchTasks.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createTask.fulfilled, (state, action) => {
        state.items.push(action.payload);
      })
      .addCase(duplicateTask.fulfilled, (state, action) => {
        state.items.push(action.payload);
      })
      .addCase(updateTask.fulfilled, (state, action) => {
        replaceTask(state, action.payload);
      })
      .addCase(bulkUpdateTasks.fulfilled, (state, action) => {
        for (const updated of action.payload) {
          replaceTask(state, updated);
        }
      })
      .addCase(logFocusSession.fulfilled, (state, action) => {
        if (action.payload.task) replaceTask(state, action.payload.task);
      })
      .addCase(addSubtask.fulfilled, (state, action) => {
        replaceTask(state, action.payload);
      })
      .addCase(updateSubtask.fulfilled, (state, action) => {
        replaceTask(state, action.payload);
      })
      .addCase(deleteSubtask.fulfilled, (state, action) => {
        replaceTask(state, action.payload);
      })
      .addCase(trashTask.fulfilled, (state, action) => {
        replaceTask(state, action.payload);
      })
      .addCase(restoreTask.fulfilled, (state, action) => {
        replaceTask(state, action.payload);
      })
      .addCase(sendTaskReminder.fulfilled, (state, action) => {
        if (action.payload.task) replaceTask(state, action.payload.task);
      })
      .addCase(deleteTaskPermanently.fulfilled, (state, action) => {
        state.items = state.items.filter((t) => t.id !== action.payload);
      })
      .addCase(emptyTrash.fulfilled, (state) => {
        state.items = state.items.filter((t) => !t.isTrashed);
      })
      .addCase(deletePage.fulfilled, (state, action) => {
        const deletedPageId = action.payload;
        for (const task of state.items) {
          if (task.page === deletedPageId && !task.isTrashed) {
            task.page = null;
            task.isTrashed = true;
            task.trashedAt = new Date().toISOString();
          }
        }
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.items = [];
        state.loading = false;
        state.error = null;
      });
  },
});

export const {
  optimisticUpdateTask,
  optimisticBulkUpdate,
  optimisticReorderTasks,
} = tasksSlice.actions;
export default tasksSlice.reducer;
