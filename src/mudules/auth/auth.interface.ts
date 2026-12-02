import type { Role } from "../../types/index.js";

export interface IUser {
    id: number
    name: string
    email: string
    role: Role
    created_at: Date
    updated_at: Date
}

export interface IUserWithPassword extends IUser {
    password: string
}
