import { Router } from "express";
import { AuthController } from "./auth.controller";

const router = Router();

router.post("/login", AuthController.logonUser)
router.post("/refresh-token", AuthController.refreshToken)

export const authRoute = router;