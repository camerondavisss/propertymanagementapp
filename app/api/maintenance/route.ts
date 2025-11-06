import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import prisma from "@/lib/prisma"
import { z } from "zod"

const maintenanceSchema = z.object({
  unitId: z.string(),
  title: z.string().min(1),
  description: z.string().min(1),
  priority: z.enum(["EMERGENCY", "HIGH", "MEDIUM", "LOW"]),
  category: z.enum([
    "PLUMBING",
    "ELECTRICAL",
    "HVAC",
    "APPLIANCE",
    "STRUCTURAL",
    "PEST_CONTROL",
    "CLEANING",
    "LANDSCAPING",
    "SECURITY",
    "OTHER"
  ]),
  images: z.array(z.string()).optional().default([]),
})

export async function POST(req: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json()
    const validated = maintenanceSchema.safeParse(body)

    if (!validated.success) {
      return NextResponse.json(
        { error: "Invalid input", details: validated.error },
        { status: 400 }
      )
    }

    const { unitId, title, description, priority, category, images } = validated.data

    // Get tenant profile for the user
    let tenantId: string | null = null

    if (session.user.role === "TENANT") {
      const tenant = await prisma.tenant.findUnique({
        where: { userId: session.user.id }
      })

      if (!tenant) {
        return NextResponse.json({ error: "Tenant profile not found" }, { status: 404 })
      }

      tenantId = tenant.id
    } else {
      // For admin/owner, use the first tenant or create a placeholder
      // In production, you'd want better handling
      tenantId = body.tenantId || session.user.id
    }

    // Create maintenance request
    const maintenanceRequest = await prisma.maintenanceRequest.create({
      data: {
        unitId,
        tenantId,
        title,
        description,
        priority,
        category,
        status: "SUBMITTED",
        images,
      },
      include: {
        unit: {
          include: {
            property: true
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
      }
    })

    return NextResponse.json(maintenanceRequest, { status: 201 })
  } catch (error) {
    console.error("Maintenance request creation error:", error)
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
      const tenant = await prisma.tenant.findUnique({
        where: { userId: session.user.id }
      })

      if (tenant) {
        whereClause = { tenantId: tenant.id }
      }
    } else if (session.user.role === "OWNER") {
      whereClause = {
        unit: {
          property: {
            ownerId: session.user.id
          }
        }
      }
    } else if (session.user.role === "ADMIN" || session.user.role === "MAINTENANCE") {
      whereClause = {
        unit: {
          property: {
            organizationId: session.user.organizationId
          }
        }
      }
    }

    const requests = await prisma.maintenanceRequest.findMany({
      where: whereClause,
      include: {
        unit: {
          include: {
            property: true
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
        },
        assignedTo: {
          select: {
            name: true,
            email: true
          }
        }
      },
      orderBy: [
        { priority: "desc" },
        { createdAt: "desc" }
      ]
    })

    return NextResponse.json(requests)
  } catch (error) {
    console.error("Maintenance requests fetch error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id, status, assignedToId, notes, actualCost, scheduledDate, completedDate } = await req.json()

    // Only admin and maintenance can update requests
    if (session.user.role !== "ADMIN" && session.user.role !== "MAINTENANCE") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const updateData: any = {}

    if (status) updateData.status = status
    if (assignedToId) updateData.assignedToId = assignedToId
    if (notes) updateData.notes = notes
    if (actualCost) updateData.actualCost = actualCost
    if (scheduledDate) updateData.scheduledDate = new Date(scheduledDate)
    if (completedDate) updateData.completedDate = new Date(completedDate)

    const maintenanceRequest = await prisma.maintenanceRequest.update({
      where: { id },
      data: updateData,
      include: {
        unit: {
          include: {
            property: true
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
      }
    })

    return NextResponse.json(maintenanceRequest)
  } catch (error) {
    console.error("Maintenance request update error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
