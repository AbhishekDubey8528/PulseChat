import express from 'express';
import { login, logout, signup, checkAuth, updateProfile } from '../controllers/auth.controller.js';
import protectRoute from '../middleware/protectRoute.js';
import { upload } from '../utils/multer.js';

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", logout);
router.get("/check", protectRoute, checkAuth);
router.put("/update-profile", protectRoute, upload.single("profilePic"), updateProfile);

export default router;
