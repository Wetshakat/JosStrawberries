import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { UserRole } from "@prisma/client";
import { prisma } from "../lib/prisma";

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const header = req.headers.authorization;

    if (!header?.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const token = header.split(" ")[1];
    const secret = process.env.JWT_SECRET;

    if (!secret) throw new Error("JWT_SECRET is not configured");

    const payload = jwt.verify(token, secret) as jwt.JwtPayload;

    if (typeof payload.sub !== "string") {
      return res.status(401).json({
        success: false,
        message: "Invalid token",
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, role: true, isActive: true },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Account unavailable",
      });
    }

    req.auth = { userId: user.id, role: user.role };
    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
}

export function authorize(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.auth) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    if (!roles.includes(req.auth.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource",
      });
    }

    next();
  };
}

export async function requireApprovedProvider(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.auth) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    if (
      req.auth.role !== UserRole.MERCHANT &&
      req.auth.role !== UserRole.TRANSPORTER
    ) {
      return res.status(403).json({
        success: false,
        message: "This resource is only available to providers",
      });
    }

    next();
  } catch (error) {
    console.error("Provider approval check error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not verify provider approval",
    });
  }
}
