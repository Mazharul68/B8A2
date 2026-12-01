

export type Role = "admin" | "user" | "super_admin" | "agent"

export const USER_ROLE = {
    admin: "admin",
    agent: 'agent',
    user: "user"
} as const