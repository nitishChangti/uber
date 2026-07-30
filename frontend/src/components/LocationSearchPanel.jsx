import React from "react";
import { useDebounce } from "./useDebounce";
import { authService } from "../service/authService";

const LocationSearchPanel = ({
  pickUp,
  setPickUp,
  destination,
  setDestination,
  locationType,
  panelOpen,
  findTrip,
  handleCurrentLocationAsPickup,
}) => {
  const [addresses, setAddresses] = React.useState([]);

  const debouncedPickUp = useDebounce(pickUp, 600);
  const debouncedDestination = useDebounce(destination, 600);

  const fetchLocationSuggestions = async (input) => {
    try {
      const response = await authService.fetchLocationSuggestions(input);
      if (response.status === 200) return response?.data?.data?.suggestions;
    } catch (err) {
      console.log(err);
    }
  };

  // 🔹 Fetch destination suggestions ONLY when active field is 'destination'
  React.useEffect(() => {
    if (
      panelOpen &&
      locationType === "destination" &&
      debouncedDestination.length > 3
    ) {
      const getSuggestions = async () => {
        const suggestions =
          await fetchLocationSuggestions(debouncedDestination);
        setAddresses(suggestions || []);
      };

      getSuggestions();
    } else if (locationType === "destination") {
      setAddresses([]);
    }
  }, [panelOpen, debouncedDestination, locationType]);

  // 🔹 Fetch pickup suggestions ONLY when active field is 'pickup'
  React.useEffect(() => {
    if (panelOpen && locationType === "pickup" && debouncedPickUp.length > 3) {
      const getSuggestions = async () => {
        const suggestions = await fetchLocationSuggestions(debouncedPickUp);
        setAddresses(suggestions || []);
      };
      getSuggestions();
    } else if (locationType === "pickup") {
      setAddresses([]);
    }
  }, [panelOpen, debouncedPickUp, locationType]);

  const handleSuggestionClick = (address, type) => {
    if (type === "pickup") {
      setPickUp(address.name);
      setAddresses([]);
    } else if (type === "destination") {
      setDestination(address.name);
      setAddresses([]);
    }
  };

  return (
    <div className="w-full h-full flex flex-col gap-3 p-4 pb-16">
      {/* 🚀 Sticky Next Button so it's ALWAYS visible when both fields are filled */}
      {pickUp && destination && (
        <button
          className="w-full p-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-md sticky top-0 z-20 cursor-pointer transition-all"
          onClick={() => {
            console.log("Navigate with:", { pickUp, destination });
            findTrip();
          }}
        >
          Next (Find Trip)
        </button>
      )}

      {/* ⭐ CURRENT LOCATION OPTION (Only for pickup) */}
      {locationType === "pickup" && (
        <div
          onClick={() => {
            handleCurrentLocationAsPickup();
          }}
          className="w-full p-3 bg-gray-100 rounded-xl flex items-center gap-3 cursor-pointer hover:bg-gray-200"
        >
          <i className="ri-navigation-fill text-blue-600 text-2xl"></i>
          <span className="text-lg font-semibold">Use Current Location</span>
        </div>
      )}

      {/* 📍 Address suggestions */}
      {addresses.map((address, index) => (
        <div
          onClick={() => handleSuggestionClick(address, locationType)}
          key={index}
          className="w-full p-3 flex flex-row gap-4 items-center border-2 border-gray-200 rounded-xl cursor-pointer hover:border-black transition"
        >
          <h1 className="w-8 h-8 rounded-full text-center bg-gray-200 flex items-center justify-center shrink-0">
            <i className="ri-map-pin-line text-lg"></i>
          </h1>
          <div className="w-full flex flex-col">
            <h1 className="text-md font-semibold">{address.name}</h1>
          </div>
        </div>
      ))}
    </div>
  );
};

export default LocationSearchPanel;
