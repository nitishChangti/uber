import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { sendMessage } from "../store/socketSlice";

function useCaptainLocation(captain, isConnected) {
  const dispatch = useDispatch();

  useEffect(() => {
    if (!captain?._id) return;
    if (!isConnected) return;

    if (!navigator.geolocation) {
      console.error("Geolocation not supported");
      return;
    }

    const updateLocation = () => {
      navigator.geolocation.getCurrentPosition((position) => {
        dispatch(
          sendMessage("update-location-captain", {
            userId: captain._id,
            location: {
              type: "Point",
              coordinates: [
                position.coords.longitude,
                position.coords.latitude,
              ],
            },
          })
        );
      });
    };

    updateLocation();

    const interval = setInterval(updateLocation, 10000);

    return () => clearInterval(interval);
  }, [captain?._id, isConnected, dispatch]);
}

export default useCaptainLocation;