import React, { useState, useEffect, useRef } from "react";
// import { logo } from "../assets";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import FinishRide from "../components/FinishRide";
import { useLocation } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-routing-machine";
import { useDispatch, useSelector } from "react-redux";
import { sendMessage } from "../store/socketSlice";

// ⭐ Fix Leaflet marker images
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// ⭐ Distance function
function getDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius (km)
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const destinationIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

const CaptainRiding = () => {
  const [finishRidePanel, setFinishRidePanel] = useState(false);
  const [remainingDistance, setRemainingDistance] = useState(null);
  const [captainLiveLocation, setCaptainLiveLocation] = useState(null);

  const finishRidePanelRef = useRef(null);
  const location = useLocation();

  const rideData = location.state?.rideData;
  const destinationCoords = location.state?.destinationCoords;

  const captain = useSelector((state) => state.captain.captainData);

  const dispatch = useDispatch();

  const mapRef = useRef(null);
  const captainMarkerRef = useRef(null);
  const routeRef = useRef(null);

  useEffect(() => {
    if (!rideData || !captain) {
      // console.log(`DEBUG: rideData ${rideData} or captain missing ${captain}`);
      return;
    }

    // console.log("DEBUG: watchPosition STARTED");

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        if (!mapRef.current) return;
        const { latitude, longitude } = pos.coords;

        // console.log(
        //   "GPS UPDATE RECEIVED:\n" +
        //     "Lat: " +
        //     latitude +
        //     "\n" +
        //     "Lng: " +
        //     longitude +
        //     "\n" +
        //     "Timestamp: " +
        //     new Date().toLocaleTimeString(),
        // );

        // 🔥 2. Check if coordinates are same as before
        // if (captainLiveLocation) {
        //   const same =
        //     captainLiveLocation.lat === latitude &&
        //     captainLiveLocation.lng === longitude;

        //   console.log(
        //     same
        //       ? "⚠️ Coordinates SAME as last update (GPS not changing)"
        //       : "✅ Coordinates CHANGED (GPS movement detected!)",
        //   );
        // }

        // Update state
        setCaptainLiveLocation({ lat: latitude, lng: longitude });

        // 🔥 3. Debug marker creation/update
        if (!captainMarkerRef.current) {
          console.log("DEBUG: Creating initial captain marker");
          captainMarkerRef.current = L.marker([latitude, longitude]).addTo(
            mapRef.current,
          );
        } else {
          console.log("DEBUG: Updating captain marker position");
          captainMarkerRef.current.setLatLng([latitude, longitude]);
        }

        // 🔥 4. Debug centering
        console.log("DEBUG: Centering map on captain");

        // mapRef.current.setView([latitude, longitude]);
        mapRef.current.panTo([latitude, longitude]);
        // 🔥 5. Debug dispatch to backend
        console.log("DEBUG: Dispatching socket location update");

        dispatch(
          sendMessage("captain-location-update", {
            rideId: rideData._id,
            captainId: captain._id,
            lat: latitude,
            lng: longitude,
          }),
        );
      },

      // Error callback
      (err) => {
        console.log("GPS Error:", err);
      },

      // High accuracy settings
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 },
    );

    return () => {
      console.log("DEBUG: watchPosition STOPPED");
      navigator.geolocation.clearWatch(watchId);
    };
  }, [rideData, captain, dispatch]);

  // ⭐ Update remaining distance immediately whenever GPS updates
  useEffect(() => {
    if (!captainLiveLocation || !destinationCoords) return;

    const dist = getDistanceKm(
      captainLiveLocation.lat,
      captainLiveLocation.lng,
      destinationCoords.lat,
      destinationCoords.lng,
    );

    setRemainingDistance(dist.toFixed(2));
  }, [captainLiveLocation, destinationCoords]);

  // ⭐ Initialize Map
  useEffect(() => {
    if (mapRef.current) return;

    mapRef.current = L.map("captain-map", {
      zoom: 15,
      center: [20.5937, 78.9629], // Default India center
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 20,
    }).addTo(mapRef.current);

    setTimeout(() => mapRef.current.invalidateSize(), 300);

     return () => {
    mapRef.current?.remove();
    mapRef.current = null;
      captainMarkerRef.current = null;
  routeRef.current = null;
  };
  }, []);

  // ⭐ Add destination marker
  useEffect(() => {
    if (!destinationCoords || !mapRef.current) return;

    L.marker([destinationCoords.lat, destinationCoords.lng], {
      icon: destinationIcon,
    }).addTo(mapRef.current);
  }, [destinationCoords]);

  const drawRoute = (from, to) => {
    if (!from || !to || !mapRef.current) return;

    // Remove old route if exists
    if (routeRef.current) {
      try {
        mapRef.current.removeControl(routeRef.current);
      } catch (error) {
        console.warn("Failed to remove old route", error);
      }
    }

    routeRef.current = L.Routing.control({
      waypoints: [L.latLng(from.lat, from.lng), L.latLng(to.lat, to.lng)],
      addWaypoints: false,
      draggableWaypoints: false,
      routeWhileDragging: false,
      show: false,
      lineOptions: { styles: [{ color: "#007bff", weight: 5 }] },
      createMarker: () => null,
    }).addTo(mapRef.current);

    // Hide info panel
    const panels = document.getElementsByClassName("leaflet-routing-container");
    if (panels.length > 0) panels[0].style.display = "none";
  };

  useEffect(() => {
    if (!captainLiveLocation || !destinationCoords) return;

    // Redraw route from new captain location to destination
    drawRoute(
      { lat: captainLiveLocation.lat, lng: captainLiveLocation.lng },
      { lat: destinationCoords.lat, lng: destinationCoords.lng },
    );
  }, [captainLiveLocation, destinationCoords]);

  // ⭐ GSAP Panel Animation
  useGSAP(() => {
    gsap.to(finishRidePanelRef.current, {
      transform: finishRidePanel ? "translateY(0)" : "translateY(100%)",
    });
  }, [finishRidePanel]);

  return (
    <div className="w-full h-screen">
      {/* Header */}
      <div className="fixed flex items-center justify-between top-5 px-5 w-full z-[9999]">
        <div className="w-20 left-7">
          <img src="https://res.cloudinary.com/dp5h93ygt/image/upload/v1785074759/logo_kxrk5h.png" alt="" />
        </div>
        <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-gray-600">
          <i className="text-2xl ri-login-box-line"></i>
        </div>
      </div>

      {/* Live Map */}
      <div className="w-full h-4/5" id="captain-map"></div>

      {/* Ride Bottom Panel */}
      <div
        onClick={() => setFinishRidePanel(true)}
        className="w-full min-h-1/5 px-4 bg-amber-300"
      >
        <h1 className="h-fit text-4xl text-center">
          <i className="ri-arrow-up-s-line"></i>
        </h1>

        <div className="w-full h-full flex gap-3 items-center justify-around">
          <h1 className="text-xl font-bold">
            {remainingDistance !== null
              ? `${remainingDistance} km left`
              : "Getting current location..."}
          </h1>

          <button className="w-[200px] h-12 rounded-xl bg-emerald-400 text-xl text-white font-semibold flex justify-center items-center">
            Confirm
          </button>
        </div>
      </div>

      {/* Finish Ride Panel */}
      <div
        ref={finishRidePanelRef}
        className="w-full h-5/6 py-4 px-2 fixed bottom-0 translate-y-full z-[9999] bg-white"
      >
        <h1
          onClick={() => setFinishRidePanel(false)}
          className="h-fit text-4xl text-center"
        >
          <i className="ri-arrow-down-s-line"></i>
        </h1>
        <FinishRide
          rideData={rideData}
          setFinishRidePanel={setFinishRidePanel}
        />
      </div>
    </div>
  );
};

export default CaptainRiding;
