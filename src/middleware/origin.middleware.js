const allowedOrigins = new Set(
  (process.env.CORS_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
);

export const requireTrustedOrigin = (req, res, next) => {
  const origin = req.get("origin");

  if (!origin || !allowedOrigins.has(origin)) {
    return res.status(403).json({
      success: false,
      message: "Request origin is not authorized.",
    });
  }

  next();
};