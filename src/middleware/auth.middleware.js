import Admin from "../models/Admin.js";

import {
  SESSION_COOKIE_NAME,
  sessionClearOptions,
} from "../config/session.js";

export const requireAuth = async (req, res, next) => {
  try {
    const adminId = req.session?.adminId;

    if (!adminId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please log in.",
      });
    }

    const admin = await Admin.findById(adminId).select(
      "_id name email role isActive lastLoginAt",
    );

    if (!admin || !admin.isActive) {
      req.session.destroy(() => {});

      res.clearCookie(
        SESSION_COOKIE_NAME,
        sessionClearOptions,
      );

      return res.status(401).json({
        success: false,
        message: "Your session is invalid. Please log in again.",
      });
    }

    req.admin = admin;

    next();
  } catch (error) {
    next(error);
  }
};

export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.admin || !allowedRoles.includes(req.admin.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource.",
      });
    }

    next();
  };
};