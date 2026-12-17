import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import axiosClient from '../utils/axiosClient';

export const registerUser = createAsyncThunk(
  'auth/register',
  async (userData, { rejectWithValue }) => {
    try {
      const response = await axiosClient.post('/user/register', userData);
      return response.data.user;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Registration failed');
    }
  }
);

export const loginUser = createAsyncThunk(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await axiosClient.post('/user/login', credentials);
      return response.data.user;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Login failed');
    }
  }
);

export const checkAuth = createAsyncThunk(
  'auth/check',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosClient.get('/user/check');
      return data.user;
    } catch (error) {
      if (error.response?.status === 401) {
        return rejectWithValue(null); 
      }
      return rejectWithValue(error.response?.data?.message || 'Session expired');
    }
  }
);

export const logoutUser = createAsyncThunk(
  'auth/logout',
  async (_, { rejectWithValue }) => {
    try {
      await axiosClient.post('/user/logout');
      return null;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Logout failed');
    }
  }
);

export const getLeaderboard = createAsyncThunk(
  'auth/getLeaderboard',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axiosClient.get('/user/leaderboard');
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch leaderboard');
    }
  }
);

export const clearNotifications = createAsyncThunk(
  'auth/clearNotifications',
  async (_, { rejectWithValue }) => {
    try {
      await axiosClient.post('/user/mark-read');
      return true;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to clear notifications');
    }
  }
);

export const deleteNotificationThunk = createAsyncThunk(
  'auth/deleteNotification',
  async (notifId, { dispatch, rejectWithValue }) => {
    try {
      dispatch(removeNotificationLocal(notifId));
      if (notifId && typeof notifId === 'string' && notifId.length === 24) {
        await axiosClient.delete(`/user/notification/${notifId}`);
      }
      return notifId;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete notification');
    }
  }
);

// --- NEW THUNK FOR PROFILE UPDATE ---
export const updateUser = createAsyncThunk(
  'auth/updateUser',
  async (userData, { rejectWithValue }) => {
    try {
      const response = await axiosClient.patch('/user/profile/update', userData);
      return response.data.user;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Update failed');
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    isAuthenticated: false,
    loading: true,
    leaderboardLoading: false, 
    leaderboard: [],           
    error: null
  },
  reducers:{
    clearError: (state) => {
      state.error = null;
    },
    removeNotificationLocal: (state, action) => {
      if (state.user && state.user.notifications) {
        state.user.notifications = state.user.notifications.filter(
          (n, i) => (n._id ? n._id !== action.payload : i !== action.payload)
        );
      }
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = !!action.payload;
        state.user = action.payload;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
  
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = !!action.payload;
        state.user = action.payload;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
  
      .addCase(checkAuth.pending, (state) => {
        if (!state.user) {
          state.loading = true;
        }
        state.error = null;
      })
      .addCase(checkAuth.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = !!action.payload;
        state.user = action.payload;
      })
      .addCase(checkAuth.rejected, (state) => {
        state.loading = false;
        state.isAuthenticated = false;
        state.user = null;
      })
  
      .addCase(logoutUser.fulfilled, (state) => {
        state.loading = false;
        state.user = null;
        state.isAuthenticated = false;
        state.leaderboard = []; 
      })

      .addCase(getLeaderboard.pending, (state) => {
        state.leaderboardLoading = true;
        state.error = null;
      })
      .addCase(getLeaderboard.fulfilled, (state, action) => {
        state.leaderboardLoading = false;
        state.leaderboard = action.payload;

        if (state.user && action.payload && Array.isArray(action.payload)) {
          const updatedMe = action.payload.find(u => u._id === state.user._id);
          if (updatedMe) {
            const solvedCount = typeof updatedMe.problemSolved === 'number'
              ? updatedMe.problemSolved
              : (Array.isArray(updatedMe.problemSolved) ? updatedMe.problemSolved.length : 0);

            state.user = { 
              ...state.user, 
              totalPoints: updatedMe.totalPoints ?? state.user.totalPoints, 
              currentStreak: updatedMe.currentStreak ?? state.user.currentStreak,
              longestStreak: updatedMe.longestStreak ?? state.user.longestStreak,
              badges: updatedMe.badges || state.user.badges,
              problemSolvedCount: solvedCount
            };
          }
        }
      })
      .addCase(getLeaderboard.rejected, (state, action) => {
        state.leaderboardLoading = false;
        state.error = action.payload;
      })

      .addCase(clearNotifications.fulfilled, (state) => {
        if (state.user && state.user.notifications) {
          state.user.notifications = state.user.notifications.map(n => ({
            ...n,
            read: true
          }));
        }
      })

      // --- NEW CASES FOR UPDATE PROFILE ---
      .addCase(updateUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload; // Updates user data across the app
      })
      .addCase(updateUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  }
});

export const { clearError, removeNotificationLocal } = authSlice.actions;
export default authSlice.reducer;
