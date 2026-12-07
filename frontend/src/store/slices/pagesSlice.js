import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { api, getApiError } from '../../lib/api';
import { logoutUser } from './authSlice';

export const fetchPages = createAsyncThunk(
  'pages/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/pages');
      return data.pages;
    } catch (err) {
      return rejectWithValue(getApiError(err, 'Failed to load pages'));
    }
  }
);

export const createPage = createAsyncThunk(
  'pages/create',
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/pages', payload);
      return data.page;
    } catch (err) {
      return rejectWithValue(getApiError(err, 'Failed to create page'));
    }
  }
);

export const updatePage = createAsyncThunk(
  'pages/update',
  async ({ id, changes }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/pages/${id}`, changes);
      return data.page;
    } catch (err) {
      return rejectWithValue(getApiError(err, 'Failed to update page'));
    }
  }
);

export const deletePage = createAsyncThunk(
  'pages/delete',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/pages/${id}`);
      return id;
    } catch (err) {
      return rejectWithValue(getApiError(err, 'Failed to delete page'));
    }
  }
);

const pagesSlice = createSlice({
  name: 'pages',
  initialState: {
    items: [],
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchPages.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPages.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchPages.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createPage.fulfilled, (state, action) => {
        state.items.push(action.payload);
      })
      .addCase(updatePage.fulfilled, (state, action) => {
        const idx = state.items.findIndex((p) => p.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(deletePage.fulfilled, (state, action) => {
        state.items = state.items.filter((p) => p.id !== action.payload);
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.items = [];
        state.loading = false;
        state.error = null;
      });
  },
});

export default pagesSlice.reducer;
