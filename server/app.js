const express = require("express");
const helmet = require("helmet");
const routes = require("./routes");
const cors = require("cors");
const paymentController = require("./controllers/payment.controller");
const {
  generalLimiter,
  loginLimiter,
  emailSendLimiter,
  verifyLimiter,
} = require("./middleware/rateLimit");

const app = express();

// Render puts one proxy in front of the app.
// Without this, every visitor would look like the same IP and share one limit.
app.set("trust proxy", 1);

app.use(helmet());

const parseAllowedOrigins = () => {
  const raw = process.env.CORS_ORIGIN;

  const defaults = ["http://localhost:5173"];

  if (!raw) return defaults;

  return [
    ...defaults,
    ...raw
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
  ];
};

const normalize = (url) => url?.replace(/\/$/, "");

const allowedOrigins = parseAllowedOrigins().map(normalize);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);

      const normalizedOrigin = normalize(origin);

      if (allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }

      return callback(new Error(`CORS blocked: ${origin}`));
    },
    credentials: true,
  }),
);

app.post(
  "/api/payments/stripe-webhook",
  express.raw({ type: "application/json" }),
  paymentController.handleStripeWebhook,
);

// Rate limits. They sit after CORS (so a 429 still carries CORS headers and
// the browser can read the message) and after the Stripe webhook (so Stripe is never limited).
app.use("/api", generalLimiter);
app.use("/api/auth/login", loginLimiter);
app.use(["/api/auth/register", "/api/auth/resend-otp"], emailSendLimiter);
app.use("/api/auth/verify-otp", verifyLimiter);

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// all routes handled here
app.use("/api", routes);

app.get("/", (req, res) => {
  res.send("API Running...");
});

module.exports = app;
