const connectDB = require("../config/db");
const User = require("../models/User");

const createAdmin = async (name, email, password, role, isDemo = false) => {
  try {
    await connectDB();
    await User.create({
      name,
      email,
      password,
      role,
      isDemo,
    });
    console.log("Admin created successfully");
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};
