import { NextResponse } from "next/server"
import { capturePayPalOrder } from "@/lib/paypal"
import { sendPaymentConfirmationEmail, sendAdminNotificationEmail } from "@/lib/email"

export async function POST(request) {
  try {
    const { orderId, userDetails, paymentDetails } = await request.json()

    const captureData = await capturePayPalOrder(orderId)

    if (captureData.status === "COMPLETED") {
      // Send confirmation email to user
      await sendPaymentConfirmationEmail(userDetails.email, {
        ...paymentDetails,
        paymentId: captureData.id,
        name: userDetails.name,
      })

      // Send notification email to admin
      await sendAdminNotificationEmail({
        ...userDetails,
        ...paymentDetails,
        paymentMethod: "PayPal",
      })

      return NextResponse.json({ success: true, captureData })
    } else {
      return NextResponse.json({ success: false, error: "Payment capture failed" })
    }
  } catch (error) {
    console.error("PayPal capture error:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
