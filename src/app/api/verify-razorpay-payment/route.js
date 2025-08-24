import { NextResponse } from "next/server"
import { verifyRazorpayPayment } from "@/lib/razorpay"
import { sendPaymentConfirmationEmail, sendAdminNotificationEmail } from "@/lib/email"

export async function POST(request) {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, userDetails, paymentDetails } =
      await request.json()

    const isValid = verifyRazorpayPayment(razorpay_order_id, razorpay_payment_id, razorpay_signature)

    if (isValid) {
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

      return NextResponse.json({ success: true, verified: true })
    } else {
      return NextResponse.json({ success: false, verified: false })
    }
  } catch (error) {
    console.error("Payment verification error:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
