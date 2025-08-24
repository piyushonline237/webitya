import { NextResponse } from "next/server"
import { verifyRazorpayPayment } from "@/lib/razorpay"
import { sendPaymentConfirmationEmail, sendAdminNotificationEmail } from "@/lib/email"

export const runtime = "nodejs" // ensure Node.js runtime

export async function POST(request) {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, userDetails, paymentDetails } =
      await request.json()

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      console.error("[v0] Missing required payment parameters")
      return NextResponse.json({ success: false, error: "Missing payment parameters" }, { status: 400 })
    }

    console.log("[v0] Verifying payment:", { razorpay_order_id, razorpay_payment_id })

    const isValid = await verifyRazorpayPayment( // 🔑 added await
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    )

    console.log("[v0] Payment verification result:", isValid)

    if (isValid) {
      try {
        if (userDetails?.email) {
          await sendPaymentConfirmationEmail(userDetails.email, {
            ...paymentDetails,
            paymentId: razorpay_payment_id,
            name: userDetails?.name ?? "Customer",
          })
        }

        await sendAdminNotificationEmail({
          ...userDetails,
          ...paymentDetails,
          paymentMethod: "Razorpay",
        })

        console.log("[v0] Emails sent successfully")
      } catch (emailError) {
        console.error("[v0] Email sending failed:", emailError)
      }

      return NextResponse.json({ success: true, verified: true })
    } else {
      console.error("[v0] Payment signature verification failed")
      return NextResponse.json({ success: false, verified: false, error: "Invalid signature" })
    }
  } catch (error) {
    console.error("[v0] Payment verification error:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
