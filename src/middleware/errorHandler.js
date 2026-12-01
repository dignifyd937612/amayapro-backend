export const errorHandler = (err, _req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  // CORS rejection.
  if (err.message === "CORS_ORIGIN_NOT_ALLOWED") {
    return res.status(403).json({
      success: false,
      message: "Origin not allowed.",
    });
  }

  // Request body size exceeded.
  if (err.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      message: "Request payload is too large.",
    });
  }

  // Invalid JSON.
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON request body.",
    });
  }

  // Database validation or casting errors.
  if (["ValidationError", "CastError"].includes(err.name)) {
    return res.status(400).json({
      success: false,
      message: "Invalid request data.",
    });
  }

  // Log internal errors, but never expose stack traces to clients.
  console.error("[API_ERROR]", err.name, err.message);

  return res.status(500).json({
    success: false,
    message: "Something went wrong. Please try again later.",
  });
};