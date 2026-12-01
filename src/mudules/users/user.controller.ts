import type { Request, Response } from "express";
import { userService } from "./user.service";

const createUser = async (req: Request, res: Response) => {
    try {
        const result = await userService.createUserIntoDB(req.body);
        res.status(201).json({
            success: true,
            message: 'user create success',
            data: result.rows[0]
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error?.message,
            error: error
        });
    }
}

const getAllUsers = async (req: Request, res: Response) => {
    try {
        const result = await userService.getUserFromDB()
        res.status(200).json({
            success: true,
            message: 'all users ',
            data: result.rows
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error?.message,
            error: error
        });
    }
}

const gatSingleUser = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const result = await userService.getSingleUserFromDB(id as string);
        if (result.rowCount === 0) {
            res.status(404).json({
                success: true,
                message: 'user not found  ',
            });
        }
        res.status(200).json({
            success: true,
            message: 'user  ',
            data: result.rows[0],
        });

    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error?.message,
            error: error
        });
    }
}
const updateUser = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const result = await userService.updateUserFromDB(req.body, id as string)

        if (result.rowCount === 0) {
            res.status(404).json({
                success: false,
                message: 'user not found  ',
            });
        }
        res.status(200).json({
            success: true,
            message: 'user Update success  ',
            data: result.rows[0],
        });

    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error?.message,
            error: error
        });
    }
}

const deleteUser = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const result = await userService.deleteUserFromDB(id as string)
        if (result.rowCount === 0) {
            res.status(404).json({
                success: false,
                message: 'user not found  ',
            });
        }
        res.status(200).json({
            success: true,
            message: 'user Delete success  ',
        });

    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error?.message,
            error: error
        });
    }
}
export const userController = {
    createUser,
    getAllUsers,
    gatSingleUser,
    updateUser,
    deleteUser
};