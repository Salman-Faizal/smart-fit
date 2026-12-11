const { READ_ONLY_METHODS, sanitizeForDemo } = require("./demoMode");

const jwt = require("jsonwebtoken");
const User = require("../models/User");
require("dotenv").config();

const protect = async (req, res, next) => {
  try {
    let token;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({ message: "Not Authorized" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;

    if (decoded.isDemo) {
      if (!READ_ONLY_METHODS.includes(req.method)) {
        return res
          .status(403)
          .json({ message: "Demo mode: this account is read-only." });
      }
      const originalJson = res.json.bind(res);
      res.json = (body) => originalJson(sanitizeForDemo(body, decoded.id));
    }

    if (decoded.role === "customer") {
      const user = await User.findById(decoded.id).select("isBanned").lean();
      if (user && user.isBanned) {
        return res
          .status(403)
          .json({ message: "Your account has been suspended." });
      }
    }

    next();
  } catch (err) {
    return res.status(401).json({ message: "Token Failed" });
  }
};

const authorize = (roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: "Forbidden" });
  }
  next();
};

const optionalProtect = (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return next();
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
  } catch (_err) {
    // ignore invalid/expired token for optional auth routes
  }

  return next();
};

module.exports = { protect, authorize, optionalProtect };
