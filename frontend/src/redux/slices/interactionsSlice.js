import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { fetchAllInteractions } from '../../services/api';

// ── Async thunk ───────────────────────────────────────────────────────────────
export const fetchInteractions = createAsyncThunk(
  'interactions/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const data = await fetchAllInteractions();
      return data; // array of InteractionOut from backend
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to fetch interactions');
    }
  }
);

// Helper: map a backend InteractionOut object to the frontend shape
function backendToFrontend(item) {
  return {
    id: item.id,
    doctorName: item.doctor_name || 'Unknown',
    clinic: item.hospital || '',
    type: 'In-person',
    products: (item.products || []).map(p => (typeof p === 'string' ? p : p.name || '')),
    notes: item.notes || '',
    followUp: (item.follow_ups && item.follow_ups.length) ? item.follow_ups[0].action : '',
    priority: 'Medium',
    status: 'Planned',
    sentiment: item.sentiment || '',
    createdAt: item.created_at,
  };
}

// ── Slice ─────────────────────────────────────────────────────────────────────
const initialState = {
  items: [],
  loading: false,
  error: null,
};

const interactionsSlice = createSlice({
  name: 'interactions',
  initialState,
  reducers: {
    addInteraction(state, action) {
      state.items.unshift(action.payload);
    },
    updateInteraction(state, action) {
      const idx = state.items.findIndex(i => i.id === action.payload.id);
      if (idx !== -1) state.items[idx] = action.payload;
    },
    removeInteraction(state, action) {
      state.items = state.items.filter(i => i.id !== action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchInteractions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchInteractions.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.map(backendToFrontend);
      })
      .addCase(fetchInteractions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { addInteraction, updateInteraction, removeInteraction } = interactionsSlice.actions;
export default interactionsSlice.reducer;
