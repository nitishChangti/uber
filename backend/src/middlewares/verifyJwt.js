import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import User from "../models/user.models.js";
import Captain from "../models/Captain.models.js"
import Jwt from "jsonwebtoken";
import BlackListToken from "../models/blackListToken.models.js";

const verifyJWT = asyncHandler(async (req, res, next) => {
  try {
    // console.log("access token available");
    const token =
      req.cookies?.accessToken ||
      req.header("Authorization")?.replace("Bearer ", "");
    // console.log("token is ",token); 
    // console.log('token exists',token,'done');
    // console.log(token.length);
    if (!token || token.length === 0) {
      // console.log("token not found");
      throw new ApiError(401, "Unauthorized request");
    }
    // Check if token is blacklisted 
    const isBlacklisted = await BlackListToken.findOne({ token });
    if (isBlacklisted) { 
      // // console.log("token not found2");
      return res.status(401).json(new ApiError(401, "Unauthorized User"));
    }
    // console.log("valid token");
    const decodedToken = Jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    // // console.log(decodedToken._id);
    const user = await User.findById(decodedToken?._id).select(
      "-password -refreshToken"
    );
      // // console.log("decoded token",decodedToken);

    // console.log(decodedToken, user);
    // // console.log('user is',user);
    if (!user) {
      // // console.log("token not found3");

      throw new ApiError(401, "Invalid Access Token");
    }
    req.user = user;
    // // console.log(req.user);
    next();
  } catch (error) {
    throw new ApiError(401, error?.message || "Invalid Access Token");
  }
});


const verifyJWTOfCaptain = asyncHandler(async (req, res, next) => {
  try {
    // // console.log("access token available");
    const token =
      req.cookies?.accessToken ||
      req.header("Authorization")?.replace("Bearer ", "");
    // console.log("token is ",token); 
    // console.log('token exists',token,'done');
    // console.log(token.length);
    if (!token || token.length === 0) {
      // // console.log("token not found");
      throw new ApiError(401, "Unauthorized request");
    }
    // Check if token is blacklisted
    const isBlacklisted = await BlackListToken.findOne({ token });
    if (isBlacklisted) { 
      // // console.log("token not found2");
      return res.status(401).json(new ApiError(401, "Unauthorized User"));
    }
    // // console.log("valid token");
    const decodedToken = Jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    // // console.log(decodedToken._id);
    const user = await Captain.findById(decodedToken?._id).select(
      "-password -refreshToken"
    );
      // // console.log("decoded token",decodedToken);

    // console.log(decodedToken, user);
    // // console.log('user is',user);
    if (!user) {
      // // console.log("token not found3");
      throw new ApiError(401, "Invalid Access Token");
    }
    req.user = user;
    // // console.log(req.user);
    next();
  } catch (error) {
    throw new ApiError(401, error?.message || "Invalid Access Token");
  }
});

export { verifyJWT, verifyJWTOfCaptain };
