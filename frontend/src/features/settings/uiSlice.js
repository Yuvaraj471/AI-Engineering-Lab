
import { createSlice } from "@reduxjs/toolkit"

const SIDEBAR_STORAGE_KEY = "ai_lab_sidebar_collapsed"

const getInitialSidebarCollapsed = () => {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true"
  } catch {
    return false
  }
}

const persistSidebarCollapsed = (collapsed) => {
  try {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed))
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

const initialState = {
  sidebarCollapsed: getInitialSidebarCollapsed(),
  theme: "dark",
  scanlinesEnabled: true,
}

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    toggleSidebar: (state) => {
      state.sidebarCollapsed = !state.sidebarCollapsed
      persistSidebarCollapsed(state.sidebarCollapsed)
    },

    setSidebarCollapsed: (state, action) => {
      state.sidebarCollapsed = Boolean(action.payload)
      persistSidebarCollapsed(state.sidebarCollapsed)
    },

    setTheme: (state, action) => {
      state.theme = action.payload
    },

    toggleScanlines: (state) => {
      state.scanlinesEnabled = !state.scanlinesEnabled
    },

    setScanlinesEnabled: (state, action) => {
      state.scanlinesEnabled = Boolean(action.payload)
    },
  },
})

export const {
  toggleSidebar,
  setSidebarCollapsed,
  setTheme,
  toggleScanlines,
  setScanlinesEnabled,
} = uiSlice.actions

export default uiSlice.reducer
