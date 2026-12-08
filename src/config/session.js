const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

const isProduction = process.env.NODE_ENV === "production";

const sameSite = isProduction ? "none" : "lax";

export const SESSION_COOKIE_NAME = isProduction
    ? "__Host-amaya.sid"
    : "amaya.sid";

export const sessionCookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite,
    path: "/",
    maxAge: SESSION_TTL_MS,
};

export const sessionClearOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite,
    path: "/",
};

export { SESSION_TTL_MS };