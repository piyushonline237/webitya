import { NextResponse } from "next/server"
import { sendMeetingReminderEmail, logEmailError, sendEmailWithRetry } from "@/lib/email"

export async function POST(request) {
  try {
    const { userEmail, meetingDetails } = await request.json()

    if (!userEmail || !meetingDetails) {
      return NextResponse.json({ success: false, error: "Missing required fields" }, { status: 400 })
    }

    // Send reminder email with retry logic
    await sendEmailWithRetry(() => sendMeetingReminderEmail(userEmail, meetingDetails))

    return NextResponse.json({ success: true })
  } catch (error) {
    logEmailError(error, "meeting-reminder", request.userEmail)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
