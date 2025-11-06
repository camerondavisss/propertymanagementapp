import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import prisma from "@/lib/prisma"
import Stripe from "stripe"
import { z } from "zod"

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2025-01-27.acacia",
})

const paymentSchema = z.object({
  leaseId: z.string(),
  amount: z.number().positive(),
  dueDate: z.string(),
  type: z.enum(["RENT", "SECURITY_DEPOSIT", "LATE_FEE", "UTILITY", "OTHER"]),
})

export async function POST(req: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json()
    const validated = paymentSchema.safeParse(body)

    if (!validated.success) {
      return NextResponse.json(
        { error: "Invalid input", details: validated.error },
        { status: 400 }
      )
    }

    const { leaseId, amount, dueDate, type } = validated.data

    // Verify lease exists and user has access
    const lease = await prisma.lease.findUnique({
      where: { id: leaseId },
      include: {
        tenant: {
          include: {
            user: true
          }
        },
        unit: {
          include: {
            property: true
          }
        }
      }
    })

    if (!lease) {
      return NextResponse.json({ error: "Lease not found" }, { status: 404 })
    }

    // Check permissions
    const isAdmin = session.user.role === "ADMIN"
    const isTenant = session.user.id === lease.tenant.userId
    const isOwner = session.user.role === "OWNER" && session.user.id === lease.unit.property.ownerId

    if (!isAdmin && !isTenant && !isOwner) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Create payment record
    const payment = await prisma.payment.create({
      data: {
        leaseId,
        tenantId: lease.tenantId,
        amount,
        type,
        status: "PENDING",
        dueDate: new Date(dueDate),
      },
    })

    return NextResponse.json(payment, { status: 201 })
  } catch (error) {
    console.error("Payment creation error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    let whereClause: any = {}

    if (session.user.role === "TENANT") {
      // Find tenant profile
      const tenant = await prisma.tenant.findUnique({
        where: { userId: session.user.id }
      })

      if (tenant) {
        whereClause = { tenantId: tenant.id }
      }
    } else if (session.user.role === "OWNER") {
      whereClause = {
        lease: {
          unit: {
            property: {
              ownerId: session.user.id
            }
          }
        }
      }
    } else if (session.user.role === "ADMIN") {
      whereClause = {
        lease: {
          unit: {
            property: {
              organizationId: session.user.organizationId
            }
          }
        }
      }
    }

    const payments = await prisma.payment.findMany({
      where: whereClause,
      include: {
        lease: {
          include: {
            unit: {
              include: {
                property: true
              }
            }
          }
        },
        tenant: {
          include: {
            user: {
              select: {
                name: true,
                email: true
              }
            }
          }
        }
      },
      orderBy: {
        dueDate: "desc"
      },
      take: 50
    })

    return NextResponse.json(payments)
  } catch (error) {
    console.error("Payments fetch error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
