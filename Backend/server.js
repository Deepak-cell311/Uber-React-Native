import express from "express";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import cors from "cors";
import rideRoutes from "./routes/rideRoutes.js";

dotenv.config();
if (!process.env.MONGO_URI || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("Set MONGO_URI and a JWT_SECRET of at least 32 characters");
  process.exit(1);
}
await connectDB();

const app = express();
app.use(cors());
app.use(express.json({limit: "16kb"}));

app.use("/api/auth", authRoutes);
app.use("/api/rides", rideRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
