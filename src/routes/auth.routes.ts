
import { Router } from "express";

import {
  login,
  refresh,
  logout,
} from "../controllers/auth.controller.js";

const router = Router();

// Admin login
router.post("/login", login);

// Refresh access token
router.post("/refresh", refresh);

// Admin logout
router.post("/logout", logout);

export default router;
