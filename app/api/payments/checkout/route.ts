import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import prisma from "@/lib/prisma"
import Stripe from "stripe"

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2025-01-27.acacia",
})

export async function POST(req: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { paymentId } = await req.json()

    // Fetch payment details
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        tenant: {
          include: {
            user: true
          }
        },
        lease: {
          include: {
            unit: {
              include: {
                property: true
              }
            }
          }
        }
      }
    })

    if (!payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 })
    }

    // Verify user has access to this payment
    if (session.user.id !== payment.tenant.userId && session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Create Stripe checkout session
    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "cad",
            product_data: {
              name: `Rent Payment - ${payment.lease.unit.property.name}`,
              description: `Unit ${payment.lease.unit.unitNumber} - ${new Date(payment.dueDate).toLocaleDateString()}`,
            },
            unit_amount: Math.round(Number(payment.amount) * 100), // Convert to cents
          },
          quantity: 1,
        },
      ],
      metadata: {
        paymentId: payment.id,
        tenantId: payment.tenantId,
        leaseId: payment.leaseId,
      },
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/payments?success=true&payment_id=${payment.id}`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/payments?canceled=true`,
    })

    // Update payment with Stripe payment ID
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        stripePaymentId: checkoutSession.id,
      },
    })

    return NextResponse.json({ url: checkoutSession.url })
  } catch (error) {
    console.error("Checkout session creation error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
