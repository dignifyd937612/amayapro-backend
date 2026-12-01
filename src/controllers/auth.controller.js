import argon2 from "argon2";

import Admin from "../models/Admin.js";

import {
  SESSION_COOKIE_NAME,
  sessionClearOptions,
} from "../config/session.js";

const regenerateSession = (session) => {
  return new Promise((resolve, reject) => {
    session.regenerate((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
};

const saveSession = (session) => {
  return new Promise((resolve, reject) => {
    session.save((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
};

// POST /api/auth/login
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.validatedBody;

    const admin = await Admin.findOne({ email }).select(
      "+passwordHash",
    );

    // Same response for invalid email and invalid password.
    if (!admin || !admin.isActive) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const passwordMatches = await argon2.verify(
      admin.passwordHash,
      password,
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Regenerate the session ID after successful authentication.
    await regenerateSession(req.session);

    // Store only the admin identifier in the server-side session.
    req.session.adminId = admin._id.toString();

    await saveSession(req.session);

    await Admin.updateOne(
      { _id: admin._id },
      { $set: { lastLoginAt: new Date() } },
    );

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      data: {
        admin: {
          id: admin._id,
          name: admin.name,
          email: admin.email,
          role: admin.role,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/auth/me
export const getCurrentAdmin = (req, res) => {
  const admin = req.admin;

  return res.status(200).json({
    success: true,
    data: {
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        lastLoginAt: admin.lastLoginAt,
      },
    },
  });
};

// POST /api/auth/logout
export const logout = (req, res, next) => {
  if (!req.session) {
    res.clearCookie(SESSION_COOKIE_NAME, sessionClearOptions);

    return res.status(200).json({
      success: true,
      message: "Logged out successfully.",
    });
  }

  req.session.destroy((error) => {
    if (error) {
      return next(error);
    }

    res.clearCookie(
      SESSION_COOKIE_NAME,
      sessionClearOptions,
    );

    return res.status(200).json({
      success: true,
      message: "Logged out successfully.",
    });
  });
};