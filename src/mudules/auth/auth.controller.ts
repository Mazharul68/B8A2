import type { Request, Response } from "express"
import { authService } from "./auth.service";
import sendResponse from "../../utils/sendResponse";

const logonUser = async (req: Request, res: Response) => {
    try {
        const result = await authService.loginUserDB(req.body)
        const { refreshToken } = result;

        res.cookie('refreshToken', refreshToken, {
            secure: false, // locally http and live https true
            httpOnly: true,
            sameSite: "lax",
            path: "/",
            domain: "localhost"
        })
        res.status(200).json({
            success: true,
            message: "user Login Fullyucess",
            data: result
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error?.message,
            error: error
        });
    }
}

const refreshToken = async (req: Request, res: Response) => {
    try {
        const result = await authService.refreshToken(req.cookies.refreshToken)
        // res.status(200).json({
        //     success: true,
        //     message: "access token generated successfully",
        //     data: result
        // });
        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "access token generated successfully",
            data: result
        })
    } catch (error: any) {
        // res.status(500).json({
        //     success: false,
        //     message: error?.message,
        //     error: error
        // });

        sendResponse(res, {
            statusCode: 500,
            success: false,
            message: error?.message,
            error: error
        })
    }
}

export const AuthController = {
    logonUser,
    refreshToken
}