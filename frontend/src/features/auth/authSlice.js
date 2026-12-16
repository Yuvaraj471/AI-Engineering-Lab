import { createSlice } from "@reduxjs/toolkit"

const initialState = {
  isAuthenticated: false,
  isLoading: true,
  error: null,
}

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setAuthenticated: (state, action) => {
      state.isAuthenticated = action.payload
      state.isLoading = false
      state.error = null
    },
    setAuthLoading: (state, action) => {
      state.isLoading = action.payload
    },
    setAuthError: (state, action) => {
      state.error = action.payload
    },
    logout: (state) => {
      state.isAuthenticated = false
      state.isLoading = false
      state.error = null
    },
    sessionExpired: (state) => {
      state.isAuthenticated = false
      state.isLoading = false
      state.error = "Your dashboard session has expired. Please sign in again."
    },
  },
})

export const {
  setAuthenticated,
  setAuthLoading,
  setAuthError,
  logout,
  sessionExpired,
} = authSlice.actions

export default authSlice.reducer