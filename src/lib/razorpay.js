// Razorpay configuration and utilities
import crypto from "crypto" // Move crypto import to top level to fix Next.js compatibility issues
const Razorpay = require("razorpay")

export const razorpayConfig = {
  key_id: process.env.RAZORPAY_KEY_ID || "rzp_live_R6NNxjOWTpFlM1",
  key_secret: process.env.RAZORPAY_KEY_SECRET || "OhYNtwBkZygOmn0Hjai2F3Ul",
}

export const createRazorpayOrder = async (amount, currency = "INR", receipt) => {
  const razorpay = new Razorpay({
    key_id: razorpayConfig.key_id,
    key_secret: razorpayConfig.key_secret,
  })

  const options = {
    amount: amount * 100, // amount in smallest currency unit
    currency,
    receipt,
    payment_capture: 1,
  }

  try {
    const order = await razorpay.orders.create(options)
    return order
  } catch (error) {
    throw new Error(`Razorpay order creation failed: ${error.message}`)
  }
}

export const verifyRazorpayPayment = (razorpay_order_id, razorpay_payment_id, razorpay_signature) => {
  const body = razorpay_order_id + "|" + razorpay_payment_id
  const expectedSignature = crypto.createHmac("sha256", razorpayConfig.key_secret).update(body.toString()).digest("hex")

  return expectedSignature === razorpay_signature
}
