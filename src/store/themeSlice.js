// themeSlice.js
import { createSlice } from '@reduxjs/toolkit';

// Function to set the initial theme class on load
const setInitialTheme = () => {
  const isDark = localStorage.getItem('theme') !== 'light';
  if (!isDark) {
    document.documentElement.classList.add('light-theme');
  } else {
    document.documentElement.classList.remove('light-theme');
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
      localStorage.setItem('theme', state.isDark ? 'dark' : 'light');
      
      // Toggle class with transition
      if (state.isDark) {
        document.documentElement.classList.remove('light-theme');
      } else {
        document.documentElement.classList.add('light-theme');
      }
    },
  },
});

export const { toggleThemeAction } = themeSlice.actions;
export default themeSlice.reducer;