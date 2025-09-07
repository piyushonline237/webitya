import { NextResponse } from "next/server"
import { clientPromise } from "@/lib/mongodb"
import { generateOTP } from "@/lib/auth"
import { sendOTPEmail } from "@/lib/nodemailer"

export async function POST(request) {
  try {
    console.log("[v0] Resend OTP request received")

    const { email } = await request.json()

    if (!email) {
      console.log("[v0] No email provided")
      return NextResponse.json({ error: "Email is required" }, { status: 400 })
    }

    console.log("[v0] Connecting to MongoDB...")
    const client = await clientPromise
    const db = client.db("webitya_lms")

    // Check if user exists and is not verified
    console.log("[v0] Checking user existence...")
    const user = await db.collection("users").findOne({ email })

    if (!user) {
      console.log("[v0] User not found")
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    if (user.isVerified) {
      console.log("[v0] User already verified")
      return NextResponse.json({ error: "Email already verified" }, { status: 400 })
    }

    // Generate new OTP
    console.log("[v0] Generating new OTP...")
    const otp = generateOTP()
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

    // Update user with new OTP
    console.log("[v0] Updating user with new OTP...")
    await db.collection("users").updateOne(
      { email },
      {
        $set: {
          otp,
          otpExpiry,
          updatedAt: new Date(),
        },
      },
    )

    // Send OTP email
    console.log("[v0] Sending OTP email...")
    await sendOTPEmail(email, otp, user.name)

    console.log("[v0] OTP resent successfully")
    return NextResponse.json({
      message: "New OTP sent successfully",
      success: true,
    })
  } catch (error) {
    console.error("[v0] Resend OTP error:", error)
    return NextResponse.json({ error: "Failed to resend OTP. Please try again." }, { status: 500 })
  }
}
