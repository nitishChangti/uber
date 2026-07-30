// import React, { useEffect, useState } from "react";
// import { Outlet } from "react-router-dom";
// import { useDispatch } from "react-redux";
// import { setUser, logout} from "./store/authSlice";
// import { authService } from "./service/authService";
// import { connectSocket, disconnectSocket } from "./store/socketSlice";

// const App = () => {
//   const dispatch = useDispatch();
//   const [bootstrapped, setBootstrapped] = useState(false);

//   useEffect(() => {
//     let isMounted = true;
//     const controller = new AbortController();
//     const bootstrapAuth = async () => {
//       try {
//         const response = await authService.getCurrentUser({
//           signal: controller.signal,
//         });
//         if (!isMounted) return;
//         // console.log(response);
//         if (response?.status === 200 && response?.data?.data?.user) {
//           // console.log(response?.data?.data?.user);
//           dispatch(setUser(response?.data?.data?.user));
//           dispatch(connectSocket(import.meta.env.VITE_BASE_URL));
//         } else {
//           dispatch(logout());
//           dispatch(disconnectSocket());
//         }
//       } catch (err) {
//         if (err?.name === "CanceledError" || err?.name === "AbortError") {
//           return;
//         }

//         if (!isMounted) return;
//         // console.error("Auth bootstrap failed:", err);
//         dispatch(logout());
//         dispatch(disconnectSocket());
//       } finally {
//         if (isMounted) {
//           setBootstrapped(true);
//         }
//       }
//     };

//     bootstrapAuth();

//     return () => {
//       isMounted = false;
//       controller.abort();
//     };
//   }, [dispatch]);

//   if (!bootstrapped) {
//     return (
//       <div className="fixed inset-0 flex items-center justify-center bg-white">
//         <div className="flex flex-col items-center gap-3">
//           <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-black" />
//           <p className="text-sm font-medium text-gray-600">Loading...</p>
//         </div>
//       </div>
//     );
//   }

//   return <Outlet />;
// };

// export default App;


import React from "react";
import { Outlet } from "react-router-dom";

const App = () => {
  return <Outlet />;
};

export default App;