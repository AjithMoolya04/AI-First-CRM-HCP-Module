import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  totals: {
    interactions: 0,
    followUps: 0,
    pendingActions: 0,
  },
  recent: [],
};

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    setDashboard(state, action) {
      state.totals = action.payload.totals;
      state.recent = action.payload.recent;
    }
  }
});

export const { setDashboard } = dashboardSlice.actions;
export default dashboardSlice.reducer;
