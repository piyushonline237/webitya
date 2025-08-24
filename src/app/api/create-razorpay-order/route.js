import { NextResponse } from "next/server"
import { createRazorpayOrder } from "@/lib/razorpay"

export async function POST(request) {
  try {
    const { amount, currency, receipt } = await request.json()

    const order = await createRazorpayOrder(amount, currency, receipt)

    return NextResponse.json({ success: true, order })
  } catch (error) {
    console.error("Razorpay order creation error:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
