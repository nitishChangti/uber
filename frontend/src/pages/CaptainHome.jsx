import React, { useState, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import "remixicon/fonts/remixicon.css";
// import { logo } from "../assets/index";
import CaptainDetails from "../components/CaptainDetails";
import RidePopUp from "../components/RidePopUp";
import ConfirmRidePopUp from "../components/ConfirmRidePopUp";
import { sendMessage, receiveMessage, offMessage } from "../store/socketSlice";
import { useSelector } from "react-redux";
import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import CaptainLiveTracking from "../components/CaptainLiveTracking.jsx";
import useCaptainLocation from "../hooks/useCaptainLocation";
import { captainService } from "../service/captainService.jsx";

const CaptainHome = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [ridePopUpPanel, setRidePopUpPanel] = useState(false);
  const [confirmRidePopUpPanel, setConfirmRidePopUpPanel] = useState(false);
  const ridePopUpPanelRef = useRef(null);
  const confirmRidePopUpPanelRef = useRef(null);
  const [ride, setRide] = useState(null);
  const captain = useSelector((state) => state.captain.captainData);
  const { isConnected } = useSelector((state) => state.socket);
  const TodayEarning = useSelector((state) => state.captain.earnings.today);
  const [showConnectionStatus, setShowConnectionStatus] = useState(false);

  useCaptainLocation(captain?._id, isConnected);

  useEffect(() => {
    if (!captain?._id || !isConnected) return;

    dispatch(
      sendMessage("join", {
        userType: "captain",
        userId: captain._id,
      }),
    );
  }, [isConnected, captain?._id, dispatch]);

  // 👇 separate effect, not mixed with location/join logic
  useEffect(() => {
    if (!isConnected) return;

    const handleNewRide = (data) => {
      console.log("New ride:", data);
      setRide(data);
      setRidePopUpPanel(true);
    };

    dispatch(receiveMessage("new-ride", handleNewRide));

    return () => {
      dispatch(offMessage("new-ride", handleNewRide));
    };
  }, [isConnected, dispatch]);

  useGSAP(() => {
    if (ridePopUpPanel) {
      gsap.to(ridePopUpPanelRef.current, {
        transform: "translateY(0)",
      });
    } else {
      gsap.to(ridePopUpPanelRef.current, {
        transform: "translateY(100%)",
      });
    }
  }, [ridePopUpPanel]);

  useGSAP(() => {
    if (confirmRidePopUpPanel) {
      gsap.to(confirmRidePopUpPanelRef.current, {
        transform: "translateY(0)",
      });
    } else {
      gsap.to(confirmRidePopUpPanelRef.current, {
        transform: "translateY(100%)",
      });
    }
  }, [confirmRidePopUpPanel]);

  async function confirmRide() {
    try {
      console.log("this is a confirm func is being called");
      const res = await captainService.confirmRide(ride._id)
      // console.log(res);
    } catch (error) {
      console.log("the error in confirm ride func");
      console.log(error);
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
    <div className="w-full h-screen">
      {showConnectionStatus && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50">
          <div
            className={`px-3 py-1 rounded-full text-sm font-medium flex items-center gap-2 shadow-md
      ${
        isConnected ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
      }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isConnected ? "bg-green-600" : "bg-red-600"
              }`}
            />
            {isConnected ? "You are online" : "You are offline"}
          </div>
        </div>
      )}
      <div className="fixed flex items-center justify-between top-5 px-5 w-full z-[999]">
        <div className="w-20 left-7">
          <img className="" src="https://res.cloudinary.com/dp5h93ygt/image/upload/v1785074759/logo_kxrk5h.png" alt="" />
        </div>
        {/* Profile Button */}
        <div
          onClick={() => navigate("/captain-profile")}
          className="bg-white rounded-full w-10 h-10 flex items-center justify-center shadow-md active:scale-90 transition"
        >
          <i className="ri-user-3-fill text-2xl"></i>
        </div>
      </div>

      {/* here make h-3/5 for section2 and for section1 h-1/2  */}
      <div className="w-full h-3/5 relative z-0">
        <CaptainLiveTracking
          pickupCoords={ride?.pickupCoords || null}
          destinationCoords={ride?.destinationCoords || null}
          onLocationUpdate={(coords) => {
            console.log("Captain Location:", coords);

            dispatch(
              sendMessage("update-location-captain", {
                userId: captain._id,
                location: {
                  type: "Point",
                  coordinates: [coords.lng, coords.lat],
                },
              }),
            );
          }}
        />
      </div>

      {/* here make h-2/5 for section2 and for section1 h-1/2  */}
      <div className="w-full h-2/5 p-4">
        <CaptainDetails />
      </div>
      <div
        ref={ridePopUpPanelRef}
        className="w-full py-5 px-2 fixed bottom-0 translate-y-full z-10 bg-white"
      >
        <h1
          onClick={() => {
            setRidePopUpPanel(false);
          }}
          className="h-fit text-4xl text-center"
        >
          <i className="ri-arrow-down-s-line"></i>
        </h1>
        <RidePopUp
          ride={ride}
          setRidePopUpPanel={setRidePopUpPanel}
          setConfirmRidePopUpPanel={setConfirmRidePopUpPanel}
          confirmRide={confirmRide}
        />
      </div>

      <div
        ref={confirmRidePopUpPanelRef}
        className="w-full h-screen py-5 px-2 fixed bottom-0 translate-y-full z-10 bg-white"
      >
        <h1
          className="h-fit text-4xl text-center"
        >
          <i className="ri-arrow-down-s-line"></i>
        </h1>
        <ConfirmRidePopUp
          ride={ride}
          setConfirmRidePopUpPanel={setConfirmRidePopUpPanel}
          setRidePopUpPanel={setRidePopUpPanel}
        />
      </div>
    </div>
  );
};

export default CaptainHome;
