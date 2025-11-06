import { NextRequest, NextResponse } from "next/server"
import bcrypt from "bcrypt"
import prisma from "@/lib/prisma"
import { z } from "zod"

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1),
  organizationName: z.string().min(1),
  role: z.enum(["ADMIN", "OWNER", "TENANT"]),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const validated = registerSchema.safeParse(body)

    if (!validated.success) {
      return NextResponse.json(
        { error: "Invalid input" },
        { status: 400 }
      )
    }

    const { email, password, name, organizationName, role } = validated.data

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    })

    if (existingUser) {
      return NextResponse.json(
        { error: "User already exists" },
        { status: 400 }
      )
    }

    // Create organization slug from name
    const slug = organizationName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    // Create organization and user in a transaction
    const user = await prisma.$transaction(async (tx) => {
      // Create organization
      const organization = await tx.organization.create({
        data: {
          name: organizationName,
          slug: slug + "-" + Date.now(), // Ensure uniqueness
          email,
          province: "NS",
        },
      })

      // Create user
      const newUser = await tx.user.create({
        data: {
          email,
          name,
          hashedPassword,
          role,
          organizationId: organization.id,
        },
      })

      // If role is TENANT, create a tenant profile
      if (role === "TENANT") {
        const [firstName, ...lastNameParts] = name.split(" ")
        const lastName = lastNameParts.join(" ") || firstName

        await tx.tenant.create({
          data: {
            userId: newUser.id,
            organizationId: organization.id,
            firstName,
            lastName,
            phone: "", // Will be updated later
            backgroundCheckStatus: "NOT_REQUIRED",
          },
        })
      }

      return newUser
    })

    return NextResponse.json(
      {
        message: "User created successfully",
        userId: user.id,
      },
      { status: 201 }
    )
  } catch (error) {
    console.error("Registration error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
