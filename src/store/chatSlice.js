import { createSlice } from '@reduxjs/toolkit';

const getTimestamp = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const initialState = {
  chatsByProblem: {},
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    initializeChat: (state, action) => {
      const { chatKey, userName, problemTitle } = action.payload;

      if (!chatKey) return;

      if (!state.chatsByProblem[chatKey]) {
        state.chatsByProblem[chatKey] = {
          messages: [
            {
              role: 'model',
              parts: [{ text: `Greetings, ${userName || 'Coder'}. I am Chaitanya. How can I assist you with "${problemTitle || 'this problem'}"?` }],
              time: getTimestamp(),
            },
          ],
          isTyping: false,
        };
      }
    },

    addUserMessage: (state, action) => {
      const { chatKey, message } = action.payload;

      if (!chatKey) return;

      if (!state.chatsByProblem[chatKey]) {
        state.chatsByProblem[chatKey] = { messages: [], isTyping: false };
      }

      state.chatsByProblem[chatKey].messages.push(message);
    },

    addAssistantPlaceholder: (state, action) => {
      const { chatKey, time } = action.payload;

      if (!chatKey) return;

      if (!state.chatsByProblem[chatKey]) {
        state.chatsByProblem[chatKey] = { messages: [], isTyping: false };
      }

      state.chatsByProblem[chatKey].messages.push({
        role: 'model',
        parts: [{ text: '' }],
        time: time || getTimestamp(),
      });
    },

    setTyping: (state, action) => {
      const { chatKey, value } = action.payload;

      if (!chatKey) return;

      if (!state.chatsByProblem[chatKey]) {
        state.chatsByProblem[chatKey] = { messages: [], isTyping: false };
      }

      state.chatsByProblem[chatKey].isTyping = value;
    },

    updateLastAssistantMessage: (state, action) => {
      const { chatKey, text, time } = action.payload;
      const chat = state.chatsByProblem[chatKey];

      if (!chat) return;

      const lastMessage = chat.messages[chat.messages.length - 1];

      if (lastMessage?.role === 'model') {
        lastMessage.parts[0].text = text;
        if (time) lastMessage.time = time;
        return;
      }

      chat.messages.push({
        role: 'model',
        parts: [{ text }],
        time: time || getTimestamp(),
      });
    },

    clearChat: (state, action) => {
      const chatKey = action.payload;
      if (chatKey) {
        delete state.chatsByProblem[chatKey];
      }
    },
  },
});

export const {
  initializeChat,
  addUserMessage,
  addAssistantPlaceholder,
  setTyping,
  updateLastAssistantMessage,
  clearChat,
} = chatSlice.actions;

export default chatSlice.reducer;
