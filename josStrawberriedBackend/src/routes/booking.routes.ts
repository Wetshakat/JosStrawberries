import { Router, Request, Response } from "express";
import { Prisma, BookingStatus, UserRole } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import {
  authenticate,
  authorize,
  requireApprovedProvider,
} from "../middleware/auth.middleware";

const router = Router();

const bookingSchema = z.object({
  coldRoomId: z.string().uuid(),
  quantityKg: z.number().int().positive(),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
}).refine((data) => data.endDate > data.startDate, {
  message: "End date must be after start date",
  path: ["endDate"],
});

// Public: discover active cold rooms belonging to approved merchants.
router.get("/cold-rooms", async (_req: Request, res: Response) => {
  try {
    const coldRooms = await prisma.coldRoom.findMany({
      where: {
        isActive: true,
        merchant: {
          user: { isActive: true },
        },
      },
      include: {
        merchant: {
          select: { businessName: true, businessAddress: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return res.json({
      success: true,
      count: coldRooms.length,
      data: coldRooms,
    });
  } catch (error) {
    console.error("Cold-room discovery error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not retrieve cold rooms",
    });
  }
});

// Public: view one active cold room.
router.get("/cold-rooms/:coldRoomId", async (req: Request, res: Response) => {
  try {
    const coldRoom = await prisma.coldRoom.findFirst({
      where: {
        id: String(req.params.coldRoomId),
        isActive: true,
        merchant: {
          user: { isActive: true },
        },
      },
      include: {
        merchant: {
          select: { businessName: true, businessAddress: true },
        },
        storageUnits: true,
      },
    });

    if (!coldRoom) {
      return res.status(404).json({
        success: false,
        message: "Cold room not found",
      });
    }

    return res.json({ success: true, data: coldRoom });
  } catch (error) {
    console.error("Cold-room detail error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not retrieve cold room",
    });
  }
});

// Customer: create a storage booking.
router.post(
  "/customer/bookings",
  authenticate,
  authorize(UserRole.CUSTOMER),
  async (req: Request, res: Response) => {
    const parsed = bookingSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking details",
        errors: parsed.error.flatten(),
      });
    }

    const { coldRoomId, quantityKg, startDate, endDate } = parsed.data;

    try {
      const customer = await prisma.customerProfile.findUnique({
        where: { userId: req.auth!.userId },
        select: { id: true },
      });

      if (!customer) {
        return res.status(404).json({
          success: false,
          message: "Customer profile not found",
        });
      }

      const booking = await prisma.$transaction(
        async (tx) => {
          const coldRoom = await tx.coldRoom.findFirst({
            where: {
              id: coldRoomId,
              isActive: true,
              merchant: {
                user: { isActive: true },
              },
            },
          });

          if (!coldRoom) {
            throw new Error("COLD_ROOM_NOT_FOUND");
          }

          const reserved = await tx.booking.aggregate({
            where: {
              coldRoomId,
              status: {
                in: [
                  BookingStatus.PENDING,
                  BookingStatus.APPROVED,
                  BookingStatus.ACTIVE,
                ],
              },
              startDate: { lt: endDate },
              endDate: { gt: startDate },
            },
            _sum: { quantityKg: true },
          });

          const alreadyReserved = reserved._sum.quantityKg ?? 0;

          if (alreadyReserved + quantityKg > coldRoom.capacityKg) {
            throw new Error("INSUFFICIENT_CAPACITY");
          }

          const days = Math.ceil(
            (endDate.getTime() - startDate.getTime()) / 86400000
          );

          const totalPrice = new Prisma.Decimal(
            coldRoom.pricePerKgPerDay.toString()
          )
            .mul(quantityKg)
            .mul(days);

          return tx.booking.create({
            data: {
              customerId: customer.id,
              coldRoomId,
              quantityKg,
              startDate,
              endDate,
              totalPrice,
            },
            include: {
              coldRoom: {
                select: {
                  id: true,
                  name: true,
                  address: true,
                  pricePerKgPerDay: true,
                  merchant: {
                    select: {
                      userId: true,
                      businessName: true,
                    },
                  },
                },
              },
            },
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
      );

      try {
        await prisma.notification.create({
          data: {
            userId: booking.coldRoom.merchant.userId,
            title: "New storage booking",
            message: `A customer submitted a booking for ${booking.quantityKg}kg at ${booking.coldRoom.name}.`,
          },
        });
      } catch (notificationError) {
        console.error("Booking notification error:", notificationError);
      }

      return res.status(201).json({
        success: true,
        message: "Storage booking submitted successfully",
        data: booking,
      });
    } catch (error) {
      if (error instanceof Error && error.message === "COLD_ROOM_NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "Cold room not found or unavailable",
        });
      }

      if (error instanceof Error && error.message === "INSUFFICIENT_CAPACITY") {
        return res.status(409).json({
          success: false,
          message: "The requested quantity exceeds available capacity for these dates",
        });
      }

      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2034"
      ) {
        return res.status(409).json({
          success: false,
          message: "Booking conflict. Please try again",
        });
      }

      console.error("Booking creation error:", error);
      return res.status(500).json({
        success: false,
        message: "Could not create booking",
      });
    }
  }
);

// Customer: view their own bookings.
router.get(
  "/customer/bookings",
  authenticate,
  authorize(UserRole.CUSTOMER),
  async (req: Request, res: Response) => {
    try {
      const customer = await prisma.customerProfile.findUnique({
        where: { userId: req.auth!.userId },
        select: { id: true },
      });

      if (!customer) {
        return res.status(404).json({
          success: false,
          message: "Customer profile not found",
        });
      }

      const bookings = await prisma.booking.findMany({
        where: { customerId: customer.id },
        include: {
          coldRoom: {
            select: {
              name: true,
              address: true,
              merchant: { select: { businessName: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      return res.json({
        success: true,
        count: bookings.length,
        data: bookings,
      });
    } catch (error) {
      console.error("Customer bookings error:", error);
      return res.status(500).json({
        success: false,
        message: "Could not retrieve bookings",
      });
    }
  }
);

// Merchant: view bookings for their own cold rooms.
router.get(
  "/merchant/bookings",
  authenticate,
  authorize(UserRole.MERCHANT),
  requireApprovedProvider,
  async (req: Request, res: Response) => {
    try {
      const bookings = await prisma.booking.findMany({
        where: {
          coldRoom: {
            merchant: { userId: req.auth!.userId },
          },
        },
        include: {
          coldRoom: { select: { name: true, address: true } },
          customer: {
            select: {
              farmName: true,
              user: { select: { fullName: true, email: true, phone: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      return res.json({
        success: true,
        count: bookings.length,
        data: bookings,
      });
    } catch (error) {
      console.error("Merchant bookings error:", error);
      return res.status(500).json({
        success: false,
        message: "Could not retrieve bookings",
      });
    }
  }
);

// Merchant: approve or reject a pending booking.
router.patch(
  "/merchant/bookings/:bookingId/decision",
  authenticate,
  authorize(UserRole.MERCHANT),
  requireApprovedProvider,
  async (req: Request, res: Response) => {
    const decisionSchema = z.object({
      status: z.enum(["APPROVED", "REJECTED"]),
    });

    const parsed = decisionSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Status must be APPROVED or REJECTED",
      });
    }

    try {
      const booking = await prisma.booking.findFirst({
        where: {
          id: String(req.params.bookingId),
          coldRoom: {
            merchant: { userId: req.auth!.userId },
          },
        },
        include: {
          customer: {
            select: { userId: true },
          },
          coldRoom: {
            select: { name: true },
          },
        },
      });

      if (!booking) {
        return res.status(404).json({
          success: false,
          message: "Booking not found",
        });
      }

      if (booking.status !== BookingStatus.PENDING) {
        return res.status(409).json({
          success: false,
          message: "Only pending bookings can be reviewed",
        });
      }

      const updated = await prisma.booking.update({
        where: { id: booking.id },
        data: { status: parsed.data.status },
      });

      try {
        await prisma.notification.create({
          data: {
            userId: booking.customer.userId,
            title: `Booking ${parsed.data.status.toLowerCase()}`,
            message: `Your booking for ${booking.coldRoom.name} has been ${parsed.data.status.toLowerCase()}.`,
          },
        });
      } catch (notificationError) {
        console.error("Booking decision notification error:", notificationError);
      }

      return res.json({
        success: true,
        message: `Booking ${parsed.data.status.toLowerCase()} successfully`,
        data: updated,
      });
    } catch (error) {
      console.error("Booking decision error:", error);
      return res.status(500).json({
        success: false,
        message: "Could not update booking",
      });
    }
  }
);

export default router;
