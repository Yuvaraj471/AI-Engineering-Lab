
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { Provider } from "react-redux"
import { RouterProvider } from "react-router-dom"

import { store } from "./app/store"
import { router } from "./app/router"
import { logout, sessionExpired } from "./features/auth/authSlice"
import { setUnauthorizedHandler } from "./services/api"
import "./index.css"

setUnauthorizedHandler(() => {
  const { isAuthenticated, isLoading } = store.getState().auth

  if (isAuthenticated) {
    store.dispatch(sessionExpired())
  } else if (isLoading) {
    store.dispatch(logout())
  }
})

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  </StrictMode>,
)
