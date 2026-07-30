import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import { captainService } from "../service/captainService";
import { login, logout, setLoading } from "../store/captainAuthSlice";
import { connectSocket, disconnectSocket } from "../store/socketSlice";

function CapProtected({ children, authentication = true }) {
  const dispatch = useDispatch();

  const authStatus = useSelector((state) => state.captain.status);
  const loading = useSelector((state) => state.captain.loading);

  useEffect(() => {
    // Already authenticated
    if (authStatus) {
      dispatch(setLoading(false));
      return;
    }
    const controller = new AbortController();

    async function bootstrapCaptain() {
      dispatch(setLoading(true));

      try {
        const response = await captainService.getCurrentCap({
          signal: controller.signal,
        });
        if (
          !controller.signal.aborted &&
          response?.status === 200 &&
          response?.data?.data?.user
        ) {
          dispatch(
            login({
              captain: response.data.data.user,
              earnings: response.data.data.earnings,
            }),
          );
          dispatch(connectSocket(import.meta.env.VITE_BASE_URL));
        } else {
          dispatch(logout());
          dispatch(disconnectSocket());
        }
      } catch (err) {
        console.log(err);
        if (controller.signal.aborted) return;
        dispatch(logout());
        dispatch(disconnectSocket());
      } finally {
        if (!controller.signal.aborted) {
          dispatch(setLoading(false));
        }
      }
    }

    bootstrapCaptain();
    return () => {
      controller.abort();
    };
  }, [authStatus, dispatch]);

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <h1>Loading...</h1>
      </div>
    );
  }

  if (authentication && !authStatus) {
    return <Navigate to="/captain-login" replace />;
  }

  if (!authentication && authStatus) {
    return <Navigate to="/captain-home" replace />;
  }

  return <>{children}</>;
}

export { CapProtected };
