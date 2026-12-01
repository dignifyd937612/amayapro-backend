import mongoose from "mongoose";
import ContactMessage from "../models/ContactMessage.js";

const getSourceMetadata = (origin) => {
  if (!origin) {
    return {
      source: "Direct API",
      sourceOrigin: null,
    };
  }

  try {
    const parsedOrigin = new URL(origin);

    if (!["http:", "https:"].includes(parsedOrigin.protocol)) {
      return {
        source: "Direct API",
        sourceOrigin: null,
      };
    }

    return {
      source: parsedOrigin.host.toLowerCase(),
      sourceOrigin: parsedOrigin.origin,
    };
  } catch {
    return {
      source: "Direct API",
      sourceOrigin: null,
    };
  }
};

export const createContact = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: "Service temporarily unavailable. Please try again.",
      });
    }

    // Determine website source from HTTP Origin.
    const sourceMetadata = getSourceMetadata(req.get("origin"));

    // Save validated contact data and backend-generated attribution.
    const contact = await ContactMessage.create({
      ...req.validatedBody,
      ...sourceMetadata,
    });

    return res.status(201).json({
      success: true,
      message: "Thank you! Your message has been received successfully.",
      data: {
        id: contact._id,
        source: contact.source,
        submittedAt: contact.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};