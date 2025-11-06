import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import Stripe from "stripe"

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2025-01-27.acacia",
})

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || ""

export async function POST(req: NextRequest) {
  try {
    const body = await req.text()
    const signature = req.headers.get("stripe-signature")

    if (!signature) {
      return NextResponse.json(
        { error: "Missing stripe-signature header" },
        { status: 400 }
      )
    }

    let event: Stripe.Event

    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
    } catch (err) {
      console.error("Webhook signature verification failed:", err)
      return NextResponse.json(
        { error: "Invalid signature" },
        { status: 400 }
      )
    }

    // Handle the event
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session

        if (session.metadata?.paymentId) {
          // Update payment status
          await prisma.payment.update({
            where: { id: session.metadata.paymentId },
            data: {
              status: "PAID",
              paidDate: new Date(),
              method: "STRIPE",
              stripeChargeId: session.payment_intent as string,
            },
          })

          // Create financial transaction record
          const payment = await prisma.payment.findUnique({
            where: { id: session.metadata.paymentId },
            include: {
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

          if (payment) {
            await prisma.financialTransaction.create({
              data: {
                organizationId: payment.lease.unit.property.organizationId,
                propertyId: payment.lease.unit.property.id,
                type: "INCOME",
                category: payment.type === "RENT" ? "RENTAL_INCOME" : "OTHER_INCOME",
                amount: payment.amount,
                date: new Date(),
                description: `Rent payment for ${payment.lease.unit.property.name} - Unit ${payment.lease.unit.unitNumber}`,
              },
            })
          }
        }
        break
      }

      case "payment_intent.payment_failed": {
        const paymentIntent = event.data.object as Stripe.PaymentIntent

        // Find payment by charge ID and mark as failed
        const payment = await prisma.payment.findFirst({
          where: { stripeChargeId: paymentIntent.id }
        })

        if (payment) {
          await prisma.payment.update({
            where: { id: payment.id },
            data: { status: "FAILED" },
          })
        }
        break
      }

      default:
        console.log(`Unhandled event type: ${event.type}`)
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error("Webhook handling error:", error)
    return NextResponse.json(
      { error: "Webhook handler failed" },
      { status: 500 }
    )
  }
}
