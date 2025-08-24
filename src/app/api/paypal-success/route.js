import { NextResponse } from "next/server"
import { capturePayPalOrder } from "@/lib/paypal"

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const token = searchParams.get("token")

    if (!token) {
      return NextResponse.redirect(new URL("/pay-online?error=missing_token", request.url))
    }

    // Capture the PayPal order
    const captureData = await capturePayPalOrder(token)

    if (captureData.status === "COMPLETED") {
      // Get stored form data (in a real app, you'd store this in a database)
      // For now, we'll redirect to a success page
      return NextResponse.redirect(
        new URL(`/receipt?payment_id=${captureData.id}&type=service&status=success`, request.url),
      )
    } else {
      return NextResponse.redirect(new URL("/pay-online?error=payment_failed", request.url))
    }
  } catch (error) {
    console.error("PayPal success handling error:", error)
    return NextResponse.redirect(new URL("/pay-online?error=processing_failed", request.url))
  }
}
