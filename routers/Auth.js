import express from "express";
import User from "../modules/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import authMiddleware from "../middleware/auth.js";
import multer from "multer";
import path from "path";
import fs from "fs";

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = "uploads/";
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir);
    }
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storage });

const router = express.Router();

router.post("/register", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: "All fields required" });

  const userExists = await User.findOne({ email });
  if (userExists) return res.status(400).json({ message: "User already exists" });

  const hashedPassword = await bcrypt.hash(password, 10);
  const isFirstUser = (await User.countDocuments()) === 0;
  
  const user = new User({ 
    name, 
    email, 
    password: hashedPassword,
    role: isFirstUser ? "Admin" : "Viewer", 
    status: "Active"
  });
  await user.save();

  res.status(201).json({ message: "User registered successfully" });
});


router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user) return res.status(400).json({ message: "User not found" });

  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.status(400).json({ message: "Wrong password" });

  const token = jwt.sign({ email: user.email }, "SecretKey123", { expiresIn: "1h" });
  
 
  const RolesUser = (await import("../modules/Rolesuser.js")).default;
  const roleData = await RolesUser.findOne({ role: user.role });

  res.json({ 
    token, 
    user: {
      name: user.name,
      email: user.email,
      role: user.role,
      permissions: roleData || (user.role === "Admin" 
        ? { canCreate: true, canRead: true, canUpdate: true, canDelete: true }
        : { canCreate: false, canRead: true, canUpdate: false, canDelete: false })
    }
  });
});


router.put("/profile", authMiddleware, upload.single("profileImage"), async (req, res) => {
  try {
    console.log("Profile update request received for:", req.user.email);
    console.log("Request body:", req.body);
    console.log("Request file:", req.file);

    const { name } = req.body;
    const updateData = { name };

    if (req.file) {
      updateData.profileImage = `/uploads/${req.file.filename}`;
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      updateData,
      { returnDocument: "after" }
    );

    if (!updatedUser) return res.status(404).json({ message: "User not found" });

    const RolesUser = (await import("../modules/Rolesuser.js")).default;
    const roleData = await RolesUser.findOne({ role: updatedUser.role });

    res.json({
      message: "Profile updated successfully",
      user: {
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        profileImage: updatedUser.profileImage,
        permissions: roleData || (updatedUser.role === "Admin" 
          ? { canCreate: true, canRead: true, canUpdate: true, canDelete: true }
          : { canCreate: false, canRead: true, canUpdate: false, canDelete: false })
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error updating profile" });
  }
});

router.put("/change-password", authMiddleware, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id);
    
    if (!user) return res.status(404).json({ message: "User not found" });

    const match = await bcrypt.compare(oldPassword, user.password);
    if (!match) return res.status(400).json({ message: "Current password is incorrect" });

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await user.save();

    res.json({ message: "Password updated successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error changing password" });
  }
});

export default router;