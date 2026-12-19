import React from "react";
import { driverPersonImg } from "../assets/index";
import { Link } from "react-router-dom";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const ConfirmRidePopUp = ({
  setConfirmRidePopUpPanel,
  setRidePopUpPanel,
  ride,
}) => {
  const navigate = useNavigate();

  const submitHander = async (e) => {
    // // console.log('submit handler called');
    e.preventDefault();
    const [pickupCoords, destinationCoords] = await Promise.all([
      getCoordinatesByAddress(ride.pickup),
      getCoordinatesByAddress(ride.destination),
    ]);
    try {
      const response = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/rides/start-ride`,
        {
          rideId: ride?._id,
          otp: e.target[0].value,
        },
        { withCredentials: true },
      );

      if (response.status === 200) {
        setConfirmRidePopUpPanel(false);
        setRidePopUpPanel(false);
        // console.log("Pickup coords:", pickupCoords);
        // console.log("Destination coords:", destinationCoords);

        //  ⭐ NOW navigate with ALL COORDS
        navigate("/captain-riding", {
          state: {
            rideData: response.data.data.ride,
            hasStarted: true,
            pickupCoords,
            destinationCoords,
          },
        });
      }
    } catch (error) {
      console.log("Error in starting ride with OTP", error);
    }
  };

async function getCoordinatesByAddress(address) {
  // // console.log('func called');
  if (!address) {
    throw new Error("Address is required");
  }

  try {
    const response = await axios.get(
      `${import.meta.env.VITE_BASE_URL}/maps/get-coordinates-key`,
      {
        params: {
          address,
        },
        withCredentials: true,
      }
    );
    // console.log("Geocoding response:", response.data);
    return response.data.data;
  } catch (error) {
    console.error("Geocoding Error:", error);
    return null;
  }
} 

  // async function getCoordinatesByAddress(address) {
  //   if (!address) throw new Error("Address is required");

  //   const options = {
  //     method: "GET",
  //     url: "https://trueway-geocoding.p.rapidapi.com/Geocode",
  //     params: { address },
  //     headers: {
  //       "X-RapidAPI-Key": `${import.meta.env.VITE_RAPIDAPI_KEY}`,
  //       "X-RapidAPI-Host": "trueway-geocoding.p.rapidapi.com",
  //     },
  //   };

  //   try {
  //     const response = await axios.request(options);

  //     if (response.data.results?.length > 0) {
  //       const loc = response.data.results[0].location;
  //       return { lat: loc.lat, lng: loc.lng };
  //     } else {
  //       return null;
  //     }
  //   } catch (error) {
  //     console.error("Geocoding Error:", error);
  //     return null;
  //   }
  // }


  const cancelRide = async () => {
    try {
      await axios.post(
        `${import.meta.env.VITE_BASE_URL}/rides/cancel`,
        { rideId: ride?._id },
        { withCredentials: true },
      );
      setConfirmRidePopUpPanel(false);
      setRidePopUpPanel(false);
    } catch (error) {
      console.error("Failed to cancel ride", error);
      // console.log("Unable to cancel ride");
    }
  };
  return (
    <div className="w-full  mt-0 py-5 px-2 flex flex-col gap-3">
      <h2 className="text-2xl font-bold">Confirm this Ride to Start</h2>
      <div className="flex justify-between items-center px-4 py-2  rounded-xl bg-gray-100">
        <div className="flex items-center gap-5">
          <img
            className=" object-cover w-12 h-12 rounded-full"
            src={driverPersonImg}
            alt=""
          />
          <h1 className="text-xl font-semibold">{ride?.user.username}</h1>
        </div>
        <div>
          <h1 className="text-xl font-semibold">2.2KM</h1>
        </div>
      </div>
      <div className="flex items-center gap-5 px-5 py-1 border-b-1 border-gray-400">
        <h3 className="text-2xl">
          <i className="ri-map-pin-user-fill"></i>
        </h3>
        <div className="">
          <h3 className="text-xl font-semibold">562/11-A</h3>
          <p className="text-lg">{ride?.pickup}</p>
        </div>
      </div>
      <div className="flex items-center gap-5 px-5 py-1 border-b-1 border-gray-400">
        <h3 className="text-2xl">
          <i className="ri-map-pin-2-fill"></i>
        </h3>
        <div>
          <h3 className="text-xl font-semibold">562/11-A</h3>
          <p className="text-lg">{ride?.destination}</p>
        </div>
      </div>
      <div className="flex items-center gap-5  px-5 py-1 ">
        <h3 className="text-2xl">
          <i className="ri-cash-line"></i>
        </h3>
        <div>
          <h3 className="text-xl font-semibold">
            <i className="ri-money-rupee-circle-line">{ride?.fare}</i>
          </h3>
          <p className="text-lg">Cash Cash</p>
        </div>
      </div>

      <div className="w-fullflex items-center justify-between gap-5 px-2 py-1 ">
        <form className="flex flex-col gap-3" onSubmit={submitHander}>
          <input
            type="text"
            className="w-full px-4 py-2 mb-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-black"
            placeholder="Enter OTP"
          />
          <div className="flex items-center justify-between gap-5 px-2 py-1 ">
            <button
              onClick={() => {
                setConfirmRidePopUpPanel(false);
              }}
              className="w-full h-12 rounded-xl bg-emerald-400 text-xl font-semibold flex justify-center items-center"
            >
              Confirm
            </button>
            <button
              onClick={() => {
                cancelRide();
              }}
              className="w-full h-12 rounded-xl bg-red-500 text-xl font-semibold"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ConfirmRidePopUp;
