import jwt from "jsonwebtoken";
import User from "../modules/User.js";

export default async function authMiddleware(req, res, next) {
  const token = req.headers["authorization"]?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "No token provided" });

  try {
    console.log("Token received:", token ? "Yes (length: " + token.length + ")" : "No");
    const decoded = jwt.verify(token, "SecretKey123");
    console.log("Token decoded successfully for:", decoded.email);
    
    const user = await User.findOne({ email: decoded.email });
    if (!user) {
      console.log("Auth Error: User not found in database for email:", decoded.email);
      return res.status(401).json({ message: "User not found" });
    }
    
    req.user = { id: user._id, email: user.email }; 
    console.log("User authorized:", req.user.email);
    next();
  } catch (err) {
    console.error("JWT Verification Error:", err.message);
    res.status(401).json({ message: "Invalid token: " + err.message });
  }
}