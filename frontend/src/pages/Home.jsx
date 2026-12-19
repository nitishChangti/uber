import React, { useEffect, useState, useReducer } from "react";
// import { logo } from "../assets/index";
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import "remixicon/fonts/remixicon.css";
import LocationSearchPanel from "../components/LocationSearchPanel";
import VehiclePanel from "../components/VehiclePanel";
import ConfirmRide from "../components/ConfirmRide";
import LookingForDriver from "../components/LookingForDriver";
import WaitingForDriver from "../components/WaitingForDriver";
import { useDispatch } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { sendMessage, receiveMessage, offMessage } from "../store/socketSlice";
import { useSelector } from "react-redux";
import axios from "axios";
import LiveTracking from "../components/LiveTracking";

const RIDE_SCREENS = {
  SEARCH: "search",
  VEHICLE: "vehicle",
  CONFIRM: "confirm",
  SEARCHING: "searching",
  WAITING: "waiting",
};

const initialRideState = {
  currentScreen: RIDE_SCREENS.SEARCH,
  vehicleType: "",
  fare: {},
  confirmRideData: null,
  isRideRequested: false,
};

function rideReducer(state, action) {
  switch (action.type) {
    case "SHOW_VEHICLE_PANEL":
      return {
        ...state,
        currentScreen: RIDE_SCREENS.VEHICLE,
        fare: action.payload,
      };

    case "VEHICLE_SELECTED":
      console.log("selected vehicle", action);
      return {
        ...state,
        vehicleType: action.payload,
        currentScreen: RIDE_SCREENS.CONFIRM,
      };

    case "RIDE_CONFIRMED":
      return {
        ...state,
        currentScreen: RIDE_SCREENS.CONFIRM,
      };
    case "CLOSE_CONFIRM_PANEL":
      return initialRideState;
    case "SEARCH_DRIVER":
      return {
        ...state,
        currentScreen: RIDE_SCREENS.SEARCHING,
        isRideRequested: true,
      };
    case "DRIVER_FOUND":
      return {
        ...state,
        currentScreen: RIDE_SCREENS.WAITING,
        confirmRideData: action.payload,
        isRideRequested: false,
      };

    case "RESET_RIDE":
      return initialRideState;

    default:
      return state;
  }
}

const Home = () => {
  const [rideState, dispatchOfReducer] = useReducer(
    rideReducer,
    initialRideState,
  );

  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [pickUp, setPickUp] = useState("");
  const [destination, setDestination] = useState("");
  const [locationType, setLocationType] = useState(null);

  const [panelOpen, setPanelOpen] = useState(false);
  const panelOpenRef = useRef(null);
  const panelCloseRef = useRef(null);

  const [liveLocation, setLiveLocation] = useState(null);
  const [showConnectionStatus, setShowConnectionStatus] = useState(false);

  const location = useLocation();
  const { isConnected } = useSelector((state) => state.socket);
  const containerRef = useRef(null);
  const vehicleFoundRef = useRef(null);
  const waitingForDriverRef = useRef(null);
  const vehiclePanelRef = useRef(null);
  const confirmRidePanelRef = useRef(null);

  const user = useSelector((state) => state.auth.userData);
  const rideCompleted = location.state?.rideCompleted === true;

  useEffect(() => {
    // ✅ Wait until user exists AND socket is connected
    if (isConnected && user && user?._id) {
      dispatch(sendMessage("join", { userType: "user", userId: user._id }));
    }
  }, [dispatch, user, isConnected]);

  useEffect(() => {
    if (rideCompleted) return;

    if (!user || !user._id) return;

    const controller = new AbortController();
    const getRecentRideNotification = async () => {
      try {
        const response = await axios.get(
          `${import.meta.env.VITE_BASE_URL}/rides/recent`,
          {
            withCredentials: true, // ✅ must be inside SAME config object
            signal: controller.signal, // 2️⃣ Pass signal to Axios
          },
        );
        const notification = response?.data?.notification;
        if (!notification) return;

        // console.log("Recovered notification:", notification);

        // 🔑 STATE RESTORATION (THIS WAS MISSING)
        if (notification.type === "RIDE_ACCEPTED") {
          dispatchOfReducer({
            type: "DRIVER_FOUND",
            payload: notification,
          });
        }

        if (notification.type === "RIDE_PENDING") {
          dispatchOfReducer({
            type: "SEARCH_DRIVER",
          });
        }

        if (notification.type === "OTP_REQUIRED") {
          navigate("/riding", {
            state: { rideData: notification },
          });
        }
      } catch (error) {
        if (axios.isCancel(error) || error.name === "CanceledError" || error.name === "AbortError") {
          // console.log("Fetch recent ride notification aborted cleanly.");
          return;
        }
        console.error(
          "something wrong went while getting a recent ride notification for user",
          error,
        );
        // console.log(
        //   "something wrong went while getting a recent ride notification for user",
        // );
      }
    };
    getRecentRideNotification();
    return () => {
      controller.abort();
    };
  }, [navigate, user._id, rideCompleted, user]);


  //Listen for ride-confirmed (only after a ride is requested)
  useEffect(() => {
    if (!isConnected || !rideState.isRideRequested) return;

    const handleRideConfirmed = (data) => {
      // console.log("🚗 Ride confirmed received from server:", data);

      dispatchOfReducer({
        type: "DRIVER_FOUND",
        payload: data,
      });
    };

    dispatch(receiveMessage("ride-confirmed", handleRideConfirmed));

    return () => {
      dispatch(offMessage("ride-confirmed", handleRideConfirmed));
    };
  }, [dispatch, isConnected, rideState.isRideRequested]);

  //Listen for ride-started (always while connected)
  useEffect(() => {
    if (!isConnected) return;

    const handleRideStarted = (data) => {
      // console.log("🚗 Ride started received from server:", data);

      dispatchOfReducer({
        type: "RESET_RIDE",
      });

      navigate("/riding", {
        state: { rideData: data },
      });
    };

    dispatch(receiveMessage("ride-started", handleRideStarted));

    return () => {
      dispatch(offMessage("ride-started", handleRideStarted));
    };
  }, [dispatch, isConnected, navigate]);
 
  useGSAP(() => {
    if (!panelCloseRef.current) return;

    if (panelOpen) {
      gsap.to(panelCloseRef.current, {
        opacity: 1,
        duration: 0.3,
        ease: "power2.inOut",
        pointerEvents: "auto",
      });
    } else {
      gsap.to(panelCloseRef.current, {
        opacity: 0,
        duration: 0.3,
        ease: "power2.inOut",
        pointerEvents: "none",
      });
    }
  }, [panelOpen]);

  useGSAP(() => {
    if (rideState.currentScreen === RIDE_SCREENS.VEHICLE) {
      gsap.to(vehiclePanelRef.current, {
        transform: "translateY(0)",
      });
    } else {
      gsap.to(vehiclePanelRef.current, {
        transform: "translateY(100%)",
      });
    }
  }, [rideState.currentScreen]);

  useGSAP(() => {
    if (!confirmRidePanelRef.current) return;
    if (rideState.currentScreen === RIDE_SCREENS.CONFIRM) {
      gsap.to(confirmRidePanelRef.current, {
        transform: "translateY(0)",
      });
    } else {
      gsap.to(confirmRidePanelRef.current, {
        transform: "translateY(100%)",
      });
    }
  }, [rideState.currentScreen]);

  useGSAP(() => {
    if (!vehicleFoundRef.current) return; // important
    if (rideState.currentScreen === RIDE_SCREENS.SEARCHING) {
      gsap.to(vehicleFoundRef.current, {
        transform: "translateY(0)",
      });
    } else {
      gsap.to(vehicleFoundRef.current, {
        transform: "translateY(100%)",
      });
    }
  }, [rideState.currentScreen]);

  useGSAP(() => {
    if (!waitingForDriverRef.current) return;
    if (rideState.currentScreen === RIDE_SCREENS.WAITING) {
      gsap.to(waitingForDriverRef.current, {
        transform: "translateY(0)",
      });
    } else {
      gsap.to(waitingForDriverRef.current, {
        transform: "translateY(100%)",
      });
    }
  }, [rideState.currentScreen]);

  async function findTrip() {
    setPanelOpen(false);
    try {
      const res = await fetch(
        `${import.meta.env.VITE_BASE_URL
        }/rides/get-fare?pickup=${encodeURIComponent(
          pickUp,
        )}&destination=${encodeURIComponent(destination)}`,
        {
          method: "GET",
          credentials: "include", // optional if you need cookies
        },
      );
      if (!res.ok) {
        throw new Error(`Server responded with status ${res.status}`);
      }
      const data = await res.json();
      dispatchOfReducer({
        type: "SHOW_VEHICLE_PANEL",
        payload: data?.data?.fare,
      });
    } catch (err) {
      console.log(err);
    }
  }

  async function createRide() {
    try {
      console.log(pickUp, destination, rideState.vehicleType);
      const res = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/rides/create`,
        {
          pickup: pickUp,
          destination: destination,
          vehicleType: rideState.vehicleType,
        },
        {
          withCredentials: true, // optional if cookies are used
        },
      );
      // console.log(res);
      dispatchOfReducer({
        type: "SEARCH_DRIVER",
      });
    } catch (err) {
      console.log(err);
    }
  }

  async function handleCurrentLocationAsPickup() {
    // if (liveLocation) {
    //   // alert("Getting GPS location...");
    //   console.log("Getting GPS location...");
    //   return;
    // }
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${liveLocation.lat}&lon=${liveLocation.lng}&format=json`,
      );
      const data = await res.json();
      const address = data?.display_name || "Current Location";
      setPickUp(address);
    } catch (err) {
      console.log("Reverse geocoding failed:", err);
    }
  }

  useEffect(() => {
    // whenever socket connects or disconnects
    setShowConnectionStatus(true);

    const timer = setTimeout(() => {
      setShowConnectionStatus(false);
    }, 5000); // 7 seconds (you can set 5000–10000)

    return () => clearTimeout(timer);
  }, [isConnected]);

  return (
    <div className=" relative w-full h-screen border-2">
      {showConnectionStatus && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50">
          <div
            className={`px-3 py-1 rounded-full text-sm font-medium flex items-center gap-2 shadow-md
      ${isConnected ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
              }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${isConnected ? "bg-green-600" : "bg-red-600"
                }`}
            />
            {isConnected ? "You are online" : "You are offline"}
          </div>
        </div>
      )}

      <div className="absolute inset-0 z-0">
        <LiveTracking onLocationUpdate={setLiveLocation} />
      </div>

      <div className="absolute top-7 w-full px-7 flex justify-between">
        <img className="w-25" src="https://res.cloudinary.com/dp5h93ygt/image/upload/v1785074759/logo_kxrk5h.png" alt="" />
        <div
          onClick={() => navigate("/profile")}
          className="bg-white rounded-full w-10 h-10 flex items-center justify-center shadow-md"
        >
          <i className="ri-user-3-fill text-2xl"></i>
        </div>
      </div>
      <div
        ref={containerRef}
        className={`absolute bottom-0 z-10 bg-white w-full flex-col flex rounded-t-2xl transition-all duration-300 ${panelOpen ? "h-screen top-0" : "h-auto"
          }`}
      >
        <div className="p-5 w-full flex flex-col gap-4 shrink-0 relative">
          <h1
            ref={panelCloseRef}
            onClick={() => setPanelOpen(false)}
            className="absolute right-10 text-3xl opacity-0 cursor-pointer z-10"
          >
            <i className="ri-arrow-down-s-line"></i>
          </h1>
          <h4 className="text-2xl font-semibold">Find a trip</h4>
          <div className="absolute w-0 h-20 top-22 left-12 rounded-full border-2"></div>
          <form
            className="flex flex-col gap-4 mb-2"
          >
            <input
              value={pickUp}
              onChange={(e) => setPickUp(e.target.value)}
              onClick={() => {
                setPanelOpen(true);
                setLocationType("pickup");
                console.log(panelOpen);
              }}
              className="w-full h-12 text-lg border-0 rounded-lg p-2 pl-15 bg-[#e8eef0f8]"
              type="text"
              placeholder="Search for a trip"
            />
            <input
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              onClick={() => {
                setPanelOpen(true);
                console.log(panelOpen);
                setLocationType("destination");
              }}
              className="w-full h-12 text-lg border-0 rounded-lg p-2 pl-15 bg-[#e8eef0f8]"
              type="text"
              placeholder="Enter your destination"
            />
          </form>
        </div>
        <div
          ref={panelOpenRef}
          className={`w-full flex-1 min-h-0 overflow-y-auto bg-white opacity-100 ${panelOpen ? "block" : "hidden"
            }`}
        >
          <LocationSearchPanel
            pickUp={pickUp}
            setPickUp={setPickUp}
            destination={destination}
            setDestination={setDestination}
            setPanelOpen={setPanelOpen}
            panelOpen={panelOpen}
            locationType={locationType}
            findTrip={findTrip}
            handleCurrentLocationAsPickup={handleCurrentLocationAsPickup} // ⭐ NEW
          />
        </div>
      </div>
      <div
        ref={vehiclePanelRef}
        className="w-full py-5 px-2 fixed bottom-0 translate-y-full z-10 bg-white"
      >
        <VehiclePanel
          dispatchOfReducer={dispatchOfReducer}
          fare={rideState.fare}
          createRide={createRide}
        />
      </div>
      {rideState.currentScreen === RIDE_SCREENS.CONFIRM && (
        <div
          ref={confirmRidePanelRef}
          className="w-full py-0 px-4 fixed bottom-0 translate-y-full z-10 bg-white"
        >
          <h1
            ref={panelCloseRef}
            onClick={() => {
              console.log(" panel close");
              console.log({
                pickUp,
                destination,
                panelOpen,
                rideState,
              });
              dispatchOfReducer({
                type: "CLOSE_CONFIRM_PANEL",
              });
            }}
            className="h-fit text-4xl text-center"
          >
            <i className="ri-arrow-down-s-line"></i>
          </h1>
          <ConfirmRide
            dispatchOfReducer={dispatchOfReducer}
            createRide={createRide}
            pickUp={pickUp}
            vehicleType={rideState.vehicleType}
            destination={destination}
            fare={rideState.fare}
          />
        </div>
      )}
      {rideState.currentScreen === RIDE_SCREENS.SEARCHING && (
        <div
          ref={vehicleFoundRef}
          className="w-full py-0 px-4  fixed bottom-0 translate-y-full z-10 bg-white"
        >
          <h1
            onClick={() => {
              dispatchOfReducer({
                type: "RESET_RIDE",
              });
            }}
            className="h-fit text-4xl text-center"
          >
            <i className="ri-arrow-down-s-line"></i>
          </h1>
          <LookingForDriver
            pickUp={pickUp}
            vehicleType={rideState.vehicleType}
            destination={destination}
            fare={rideState.fare}
          />
        </div>
      )}
      {rideState.currentScreen === RIDE_SCREENS.WAITING && (
        <div
          ref={waitingForDriverRef}
          className="w-full py-0 px-4 fixed bottom-0 translate-y-full z-10 bg-white"
        >
          <h1
            onClick={() => {
              dispatchOfReducer({
                type: "RESET_RIDE",
              });
            }}
            className="h-fit text-4xl text-center"
          >
            <i className="ri-arrow-down-s-line"></i>
          </h1>
          <WaitingForDriver confirmRideData={rideState.confirmRideData} />
        </div>
      )}
    </div>
  );
};

export default Home;
