import { z } from "zod";
import { registry } from "../openapi.ts";

const CATEGORIES = ["sale", "service", "job", "other"];

const AnnouncementBase = z.object({
  title: z.string().min(5).max(50).openapi({ example: "Продам ноутбук ASUS", description: "Minimum 5, maximum 50 characters" }),
  description: z.string().min(10).openapi({ example: "Відмінний стан, 16GB RAM, SSD 512GB", description: "Minimum 10 characters" }),
  price: z.number().int().positive().openapi({ example: 18000, description: "Positive integer" }),
  category: z.enum(CATEGORIES as [string, ...string[]]).openapi({ example: "sale", description: "One of: sale, service, job, other" }),
});

export const CreateAnnouncementSchema = registry.register(
  "Create Announcement",
  AnnouncementBase,
);

export const UpdateAnnouncementSchema = registry.register(
  "Update Announcement",
  AnnouncementBase.partial().refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  }),
);

export const GetAnnouncementQuerySchema = registry.register(
  "Get Announcement",
  z.object({
    page: z.coerce.number().int().min(1).optional(),
    sort: z.enum(["newest", "oldest"]).optional(),
    search: z.string().min(1).optional(),
  }),
);

export const AnnouncementParamsSchema = registry.register(
  "CategoryParams",
  z.object({
    id: z.coerce.number().int().positive(),
  }),
);

export type CreateAnnouncementBody = z.infer<typeof CreateAnnouncementSchema>;
export type UpdateAnnouncementBody = z.infer<typeof UpdateAnnouncementSchema>;
export type GetAnnouncementQueryBody = z.infer<
  typeof GetAnnouncementQuerySchema
>;
export type AnnouncementParamsBody = z.infer<typeof AnnouncementParamsSchema>;

// routes for OpenApi
registry.registerPath({
  method: "get",
  path: "/announcements",
  tags: ["Announcement"],
  summary: "Get all announcements with pagination, filtering and sorting",
  request: {
    query: GetAnnouncementQuerySchema,
  },
  responses: {
    200: { description: "List of announcements with pagination metadata" },
  },
});

registry.registerPath({
  method: "get",
  path: "/announcements/{id}",
  tags: ["Announcement"],
  summary: "Get an announcement by id",
  request: {
    params: AnnouncementParamsSchema,
  },
  responses: {
    200: { description: "Announcement retrieved successfully" },
    404: { description: "Announcement not found" },
  },
});

registry.registerPath({
  method: "post",
  path: "/announcements",
  tags: ["Announcement"],
  summary: "Create a new Announcement",
  description: "Allowed categories: sale, service, job, other",
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        "application/json": { schema: CreateAnnouncementSchema },
      },
    },
  },
  responses: {
    201: { description: "Announcement created successfully" },
    401: { description: "Unauthorized" },
    422: { description: "Validation error" },
  },
});

registry.registerPath({
  method: "patch",
  path: "/announcements/{id}",
  tags: ["Announcement"],
  summary: "Update Announcement",
  description: "Allowed categories: sale, service, job, other",
  security: [{ bearerAuth: [] }],
  request: {
    params: AnnouncementParamsSchema,
    body: {
      content: {
        "application/json": {
          schema: UpdateAnnouncementSchema,
        },
      },
    },
  },
  responses: {
    200: { description: "Announcement updated successfully" },
    401: { description: "Unauthorized" },
    403: { description: "Access denied" },
    404: { description: "Announcement not found" },
    422: { description: "Validation error" },
  },
});

registry.registerPath({
  method: "delete",
  path: "/announcements/{id}",
  tags: ["Announcement"],
  summary: "Delete Announcement",
  security: [{ bearerAuth: [] }],
  request: {
    params: AnnouncementParamsSchema,
  },
  responses: {
    204: { description: "Announcement deleted successfully" },
    401: { description: "Unauthorized" },
    403: { description: "Access denied" },
    404: { description: "Announcement not found" },
  },
});
