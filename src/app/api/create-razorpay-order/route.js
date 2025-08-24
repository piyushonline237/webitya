import { NextResponse } from "next/server"
import { createRazorpayOrder } from "@/lib/razorpay"

export const runtime = "nodejs" // important for Razorpay SDK

export async function POST(request) {
  try {
    const { amount, currency, receipt } = await request.json()

    if (!amount || !currency || !receipt) {
      console.error("[v0] Missing required parameters")
      return NextResponse.json({ success: false, error: "Missing required parameters" }, { status: 400 })
    }

    const order = await createRazorpayOrder(amount, currency, receipt)

    return NextResponse.json({ success: true, order })
  } catch (error) {
    console.error("Razorpay order creation error:", error)
    return NextResponse.json(
      { success: false, error: error?.message || "Order creation failed" },
      { status: 500 }
    )
  }
}
