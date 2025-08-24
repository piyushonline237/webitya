import { NextResponse } from "next/server"

export async function GET(request) {
  // Redirect back to pay online page with cancellation message
  return NextResponse.redirect(new URL("/pay-online?cancelled=true", request.url))
}
