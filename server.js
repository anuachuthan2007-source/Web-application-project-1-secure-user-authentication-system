require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({limit: "10kb"}));

app.use("/api", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30
}));

mongoose.connect(process.env.MONGO_URI)
.then(() => console.log("MongoDB Connected"))
.catch(err => console.log("Database Error:", err.message));

const User = mongoose.model("User", {
  name: {type: String, required: true},
  email: {type: String, required: true, unique: true},
  password: {type: String, required: true},
  role: {type: String, default: "user"}
});

app.post("/api/register", async (req, res) => {
  try {
    const {name, email, password} = req.body;

    if (!name || !email || !password ||
        password.length < 8 || password.length > 72) {
      return res.status(400).json({
        message: "Password must be 8-72 characters."
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    const existing = await User.findOne({email: cleanEmail});

    if (existing) {
      return res.status(409).json({
        message: "Email already registered."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await User.create({
      name: name.trim(),
      email: cleanEmail,
      password: hashedPassword,
      role: "user"
    });

    res.status(201).json({
      message: "Registration successful!"
    });

  } catch (err) {
    res.status(500).json({message: "Registration failed."});
  }
});

app.post("/api/login", async (req, res) => {
  try {
    const {email, password} = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Enter email and password."
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        message: "Invalid email or password."
      });
    }

    const token = jwt.sign(
      {id: user._id},
      process.env.JWT_SECRET,
      {expiresIn: "15m"}
    );

    res.json({
      message: "Login successful!",
      token,
      user: {
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (err) {
    res.status(500).json({message: "Login failed."});
  }
});

function authenticate(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({message: "Login required."});
  }

  try {
    req.user = jwt.verify(
      header.split(" ")[1],
      process.env.JWT_SECRET
    );
    next();
  } catch {
    return res.status(401).json({
      message: "Invalid or expired session."
    });
  }
}

app.get("/api/dashboard", authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");

    if (!user) {
      return res.status(404).json({message: "User not found."});
    }

    res.json({user});
  } catch {
    res.status(500).json({message: "Dashboard error."});
  }
});

// CHANGE PASSWORD
app.post("/api/change-password", authenticate, async (req, res) => {
  try {
    const {oldPassword, newPassword} = req.body;

    if (!oldPassword || !newPassword ||
        newPassword.length < 8 || newPassword.length > 72) {
      return res.status(400).json({
        message: "New password must be 8-72 characters."
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found."
      });
    }

    const isMatch = await bcrypt.compare(
      oldPassword,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        message: "Old password is incorrect."
      });
    }

    if (oldPassword === newPassword) {
      return res.status(400).json({
        message: "Choose a different new password."
      });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();

    res.json({
      message: "Password changed successfully. Please login again."
    });

  } catch {
    res.status(500).json({
      message: "Password change failed."
    });
  }
});

app.listen(3000, () => {
  console.log("Server running on port 3000");
});