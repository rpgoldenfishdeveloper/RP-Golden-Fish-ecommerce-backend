
import type { AdminRole } from "../generated/prisma/client.js";

declare global {
  namespace Express {
    interface Request {
      admin: {
        id: string;
        name: string;
        email: string;
        role: AdminRole;
      };

      // Single image (Category)
      image?: {
        url: string;
        publicId: string;
      };

      // Multiple images (Product)
      images?: {
        url: string;
        publicId: string;
      }[];
    }
  }
}

export {};
