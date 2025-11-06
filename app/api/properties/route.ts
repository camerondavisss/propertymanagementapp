import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import prisma from "@/lib/prisma"
import { z } from "zod"

const propertySchema = z.object({
  name: z.string().min(1),
  address: z.string().min(1),
  city: z.string().min(1),
  province: z.string().default("NS"),
  postalCode: z.string().min(1),
  type: z.enum(["SINGLE_FAMILY", "MULTI_FAMILY", "APARTMENT", "CONDO", "TOWNHOUSE", "COMMERCIAL", "MIXED_USE"]),
  description: z.string().optional(),
  imageUrl: z.string().optional(),
  purchaseDate: z.string().optional(),
  purchasePrice: z.number().optional(),
  currentValue: z.number().optional(),
})

export async function POST(req: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (session.user.role !== "ADMIN" && session.user.role !== "OWNER") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const body = await req.json()
    const validated = propertySchema.safeParse(body)

    if (!validated.success) {
      return NextResponse.json(
        { error: "Invalid input", details: validated.error },
        { status: 400 }
      )
    }

    const data = validated.data

    const property = await prisma.property.create({
      data: {
        ...data,
        organizationId: session.user.organizationId,
        ownerId: session.user.role === "OWNER" ? session.user.id : body.ownerId,
        purchaseDate: data.purchaseDate ? new Date(data.purchaseDate) : null,
      },
    })

    return NextResponse.json(property, { status: 201 })
  } catch (error) {
    console.error("Property creation error:", error)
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

    const properties = await prisma.property.findMany({
      where: session.user.role === "OWNER"
        ? { ownerId: session.user.id }
        : { organizationId: session.user.organizationId },
      include: {
        units: true,
        owner: {
          select: {
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    })

    return NextResponse.json(properties)
  } catch (error) {
    console.error("Properties fetch error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
