import React from "react";
import { Link } from "react-router-dom";

const Start = () => {
  return (
    <div className="relative w-full h-screen flex flex-col  bg-[#f3d1d1] overflow-x-hidden">
      {/* Uber logo */}
      <div className="absolute top-6 left-4 text-black font-semibold text-lg z-10">
        <img className="w-20 ml-5 mt-5" src="https://res.cloudinary.com/dp5h93ygt/image/upload/v1785074759/logo_kxrk5h.png" alt="" />
      </div>

      {/* Main illustration */}
      <div className="flex-grow flex items-center justify-center  h-[75.4%]">
        <img
          src="https://res.cloudinary.com/dp5h93ygt/image/upload/v1772423435/homepage_img_onu52r.png"
          alt="Uber Traffic Light"
          className="w-full h-full  object-cover"
        />
      </div>

      {/* Bottom CTA section */}
      <div className=" w-full bg-white px-6 py-6 rounded-t-3xl shadow-inner text-center ">
        <h2 className="text-lg font-semibold mb-4 text-black">
          Get started with Uber
        </h2>
        <Link to="/login">
          <button className="w-full bg-black text-white py-3 rounded-full text-base font-medium flex items-center justify-center gap-2">
            Continue <span className="text-xl">→</span>
          </button>
        </Link>
        <div className="w-full flex justify-center mt-5">
          <div className="w-14 h-1 rounded-full bg-black/20"></div>
        </div>
      </div>
    </div>
  );
};

export default Start;
