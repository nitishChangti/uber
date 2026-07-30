// import { useSelector } from "react-redux";
// import { Navigate } from "react-router-dom";

// function Protected({ children, authentication = true }) {
//   const authStatus = useSelector((state) => state.auth.status);
//   const loading = useSelector((state) => state.auth.loading);

//   if (loading) {
//     return <h1>Loading...</h1>;
//   }

//   if (authentication && !authStatus) {
//     return <Navigate to="/login" replace />;
//   }

//   if (!authentication && authStatus) {
//     return <Navigate to="/" replace />;
//   }

//   return <>{children}</>;
// }

// export { Protected };

import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import { authService } from "../service/authService";
import {
  setUser,
  logout,
  setLoading,
} from "../store/authSlice";
import {
  connectSocket,
  disconnectSocket,
} from "../store/socketSlice";

function Protected({ children, authentication = true }) {
  const dispatch = useDispatch();

  const authStatus = useSelector((state) => state.auth.status);
  const loading = useSelector((state) => state.auth.loading);

  useEffect(() => {
    // Already authenticated
    if (authStatus) {
      dispatch(setLoading(false));
      return;
    }

    async function bootstrapUser() {
      dispatch(setLoading(true));

      try {
        const response = await authService.getCurrentUser();

        if (response?.status === 200 && response?.data?.data?.user) {
          dispatch(setUser(response.data.data.user));
          dispatch(connectSocket(import.meta.env.VITE_BASE_URL));
        } else {
          dispatch(logout());
          dispatch(disconnectSocket());
        }
      } catch (err) {
        dispatch(logout());
        dispatch(disconnectSocket());
      } finally {
        dispatch(setLoading(false));
      }
    }

    bootstrapUser();
  }, [authStatus, dispatch]);

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <h1>Loading...</h1>
      </div>
    );
  }

  if (authentication && !authStatus) {
    return <Navigate to="/login" replace />;
  }

  if (!authentication && authStatus) {
    return <Navigate to="/home" replace />;
  }

  return <>{children}</>;
}

export { Protected };