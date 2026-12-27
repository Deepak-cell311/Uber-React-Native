import User from "../models/User.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

const generateToken = (id) => {
  return jwt.sign({ id: String(id) }, process.env.JWT_SECRET, { expiresIn: "30d", algorithm: "HS256" });
};

export const registerUser = async (req, res) => {
  const { username, email, phone, password } = req.body || {};
  if (![username,email,phone,password].every(v => typeof v === "string" && v.trim()) || email.length > 254 || username.length > 100 || phone.length > 30 || Buffer.byteLength(password) > 72) return res.status(400).json({message:"Invalid registration details"});

  try {
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: "Email already exists" });

    const newUser = await User.create({ username, email, phone, password });
    const token = generateToken(newUser._id);

    res.status(201).json({
      _id: newUser._id,
      username: newUser.username,
      email: newUser.email,
      token,
    });
  } catch (error) {
    if (error.code === 11000) return res.status(400).json({ message: "Email already exists" });
    res.status(500).json({ message: "Registration failed" });
  }
};


export const loginUser = async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || typeof password !== "string" || email.length > 254 || Buffer.byteLength(password) > 72) return res.status(400).json({message:"Invalid login details"});

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: "Invalid credentials" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ message: "Invalid credentials" });

    const token = generateToken(user._id);

    res.status(200).json({
      _id: user._id,
      email: user.email,
      username: user.username,
      token,
    });
  } catch (error) {
    res.status(500).json({ message: "Login failed" });
  }
};