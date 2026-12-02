import { Router } from "express";
import { AuthController } from "./auth.controller.js";
import validateRequest from "../../middleware/validateRequest.js";
import { loginSchema, signupSchema } from "./auth.validation.js";

const router = Router();

router.post("/signup", validateRequest({ body: signupSchema }), AuthController.signupUser)
router.post("/login", validateRequest({ body: loginSchema }), AuthController.loginUser)

export const authRoute = router;
