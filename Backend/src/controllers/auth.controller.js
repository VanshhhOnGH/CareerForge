const userModel = require("../models/user.model");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const tokenBlacklistModel = require("../models/blacklist.model");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

/**
 * Shared cookie options for auth tokens.
 * On separate deployed domains (e.g. frontend.vercel.app -> backend.vercel.app),
 * cross-origin cookies require `sameSite: "none"` and `secure: true`.
 */
const isCrossSiteProd =
  process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);

const getCookieOptions = () => ({
  httpOnly: true,
  sameSite: isCrossSiteProd ? "none" : "lax",
  secure: isCrossSiteProd,
  maxAge: 24 * 60 * 60 * 1000, // 1 day
});

const getClearCookieOptions = () => ({
  httpOnly: true,
  sameSite: isCrossSiteProd ? "none" : "lax",
  secure: isCrossSiteProd,
});

/**
 * @name registerUserController
 * @description register a new user, expects username, email and password in the request body
 * @access Public
 */
const registerUserController = asyncHandler(async (req, res) => {
  const { username, email, password } = req.body;

  if (!username?.trim() || !email?.trim() || !password) {
    throw new ApiError(400, "Please provide username, email and password.");
  }

  if (password.length < 6) {
    throw new ApiError(400, "Password must be at least 6 characters long.");
  }

  const isUserAlreadyExists = await userModel.findOne({
    $or: [{ username: username.trim() }, { email: email.trim().toLowerCase() }],
  });

  if (isUserAlreadyExists) {
    throw new ApiError(409, "Account already exists with this email address or username.");
  }

  const hash = await bcrypt.hash(password, 10);

  const user = await userModel.create({
    username: username.trim(),
    email: email.trim().toLowerCase(),
    password: hash,
  });

  const token = jwt.sign(
    { id: user._id, username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: "1d" },
  );

  res.cookie("token", token, getCookieOptions());

  res.status(201).json({
    success: true,
    message: "User registered successfully",
    user: {
      id: user._id,
      username: user.username,
      email: user.email,
    },
  });
});

/**
 * @name loginUserController
 * @description login a user, expects email and password in the request body
 * @access Public
 */
const loginUserController = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email?.trim() || !password) {
    throw new ApiError(400, "Please provide both email and password.");
  }

  const user = await userModel.findOne({ email: email.trim().toLowerCase() });

  if (!user) {
    throw new ApiError(401, "Invalid email or password.");
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid email or password.");
  }

  const token = jwt.sign(
    { id: user._id, username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: "1d" },
  );

  res.cookie("token", token, getCookieOptions());
  res.status(200).json({
    success: true,
    message: "User loggedIn successfully.",
    user: {
      id: user._id,
      username: user.username,
      email: user.email,
    },
  });
});

/**
 * @name logoutUserController
 * @description clear token from user cookie and add the token in blacklist
 * @access public
 */
const logoutUserController = asyncHandler(async (req, res) => {
  const token = req.cookies.token;

  if (token) {
    await tokenBlacklistModel.create({ token });
  }

  res.clearCookie("token", getClearCookieOptions());

  res.status(200).json({
    success: true,
    message: "User logged out successfully",
  });
});

/**
 * @name getMeController
 * @description get the current logged in user details.
 * @access private
 */
const getMeController = asyncHandler(async (req, res) => {
  const user = await userModel.findById(req.user.id);

  if (!user) {
    throw new ApiError(404, "User account not found.");
  }

  res.status(200).json({
    success: true,
    message: "User details fetched successfully",
    user: {
      id: user._id,
      username: user.username,
      email: user.email,
    },
  });
});

module.exports = {
  registerUserController,
  loginUserController,
  logoutUserController,
  getMeController,
};
