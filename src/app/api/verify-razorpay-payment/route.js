import { NextResponse } from "next/server"
import { verifyRazorpayPayment } from "@/lib/razorpay"
import { sendPaymentConfirmationEmail, sendAdminNotificationEmail } from "@/lib/email"

export async function POST(request) {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, userDetails, paymentDetails } =
      await request.json()

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      console.error("[v0] Missing required payment parameters")
      return NextResponse.json({ success: false, error: "Missing payment parameters" }, { status: 400 })
    }

    console.log("[v0] Verifying payment:", { razorpay_order_id, razorpay_payment_id })

    const isValid = verifyRazorpayPayment(razorpay_order_id, razorpay_payment_id, razorpay_signature)

    console.log("[v0] Payment verification result:", isValid)

    if (isValid) {
      try {
        // Send confirmation email to user
        await sendPaymentConfirmationEmail(userDetails.email, {
          ...paymentDetails,
          paymentId: razorpay_payment_id,
          name: userDetails.name,
        })

        // Send notification email to admin
        await sendAdminNotificationEmail({
          ...userDetails,
          ...paymentDetails,
          paymentMethod: "Razorpay",
        })

        console.log("[v0] Emails sent successfully")
      } catch (emailError) {
        console.error("[v0] Email sending failed:", emailError)
        // Don't fail the payment verification if email fails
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
