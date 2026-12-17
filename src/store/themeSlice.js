// themeSlice.js
import { createSlice } from '@reduxjs/toolkit';

// Function to set the initial theme class on load
const setInitialTheme = () => {
  const isDark = typeof window !== 'undefined' ? localStorage.getItem('theme') !== 'light' : true;
  if (typeof document !== 'undefined') {
    if (!isDark) {
      document.documentElement.classList.add('light-theme');
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.remove('light-theme');
      document.documentElement.classList.add('dark');
    }
  }
  return isDark;
};

const themeSlice = createSlice({
  name: 'theme',
  initialState: {
    isDark: setInitialTheme(),
  },
  reducers: {
    toggleThemeAction: (state) => {
      state.isDark = !state.isDark;
      if (typeof window !== 'undefined') {
        localStorage.setItem('theme', state.isDark ? 'dark' : 'light');
      }
      
      // Synchronize both .light-theme and Tailwind standard .dark
      if (typeof document !== 'undefined') {
        if (state.isDark) {
          document.documentElement.classList.remove('light-theme');
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.add('light-theme');
          document.documentElement.classList.remove('dark');
        }
      }
    },
  },
});

export const { toggleThemeAction } = themeSlice.actions;
export default themeSlice.reducer;
