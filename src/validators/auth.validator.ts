import { z } from "zod";
import { registry } from "../openapi.ts";

export const RegisterSchema = registry.register(
  "Register",
  z.object({
    username: z.string().min(3).max(30).openapi({ example: "ivan_petrenko", description: "Minimum 3, maximum 30 characters" }),
    email: z.email().openapi({ example: "ivan@example.com" }),
    password: z.string().min(6).openapi({ example: "password123", description: "Minimum 6 characters" }),
    name: z.string().min(2).openapi({ example: "Іван", description: "Minimum 2 characters" }),
  }),
);

export const LoginSchema = registry.register(
  "Login",
  z.object({
    username: z.string().min(1).openapi({ example: "ivan_petrenko" }),
    password: z.string().min(1).openapi({ example: "password123" }),
  }),
);

export const RefreshSchema = registry.register(
  "Refresh Token",
  z.object({
    refreshToken: z.string().min(1).openapi({ example: "your_refresh_token_here" }),
  }),
);

export type RegisterBody = z.infer<typeof RegisterSchema>;
export type LoginBody = z.infer<typeof LoginSchema>;
export type RefreshBody = z.infer<typeof RefreshSchema>;

// routes for OpenApi
registry.registerPath({
  method: "post",
  path: "/auth/register",
  tags: ["Auth"],
  summary: "Register a new user",
  request: {
    body: {
      content: {
        "application/json": { schema: RegisterSchema },
      },
    },
  },
  responses: {
    201: { description: "User registered successfully" },
    409: { description: "Username or email already taken" },
    422: { description: "Validation error" },
  },
});

registry.registerPath({
  method: "post",
  path: "/auth/login",
  tags: ["Auth"],
  summary: "Login user",
  request: {
    body: {
      content: {
        "application/json": { schema: LoginSchema },
      },
    },
  },
  responses: {
    200: { description: "Login successful" },
    401: { description: "Invalid credentials" },
    422: { description: "Validation error" },
  },
});

registry.registerPath({
  method: "post",
  path: "/auth/refresh",
  tags: ["Auth"],
  summary: "Refresh token pair",
  responses: {
    200: { description: "Tokens refreshed successfully" },
    401: { description: "Invalid or expired refresh token" },
  },
});

registry.registerPath({
  method: "post",
  path: "/auth/logout",
  tags: ["Auth"],
  summary: "Logout user",
  security: [{ bearerAuth: [] }],
  responses: {
    204: { description: "Logged out successfully" },
  },
});

registry.registerPath({
  method: "get",
  path: "/auth/me",
  tags: ["Auth"],
  summary: "User Profile",
  security: [{ bearerAuth: [] }],
  responses: {
    200: { description: "Current user profile" },
    401: { description: "Token not provided or invalid" },
  },
});
