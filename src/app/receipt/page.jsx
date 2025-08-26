"use client"

import { useEffect, useState } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { CheckCircle, Download, Mail, Calendar, FileText, AlertCircle } from "lucide-react"
import { downloadReceipt } from "../../lib/receipt-generator"

export default function Receipt() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [receiptData, setReceiptData] = useState(null)
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const generateBrowserFingerprint = () => {
    const canvas = document.createElement("canvas")
    const ctx = canvas.getContext("2d")
    ctx.textBaseline = "top"
    ctx.font = "14px Arial"
    ctx.fillText("Browser fingerprint", 2, 2)

    const fingerprint = [
      navigator.userAgent,
      navigator.language,
      screen.width + "x" + screen.height,
      new Date().getTimezoneOffset(),
      canvas.toDataURL(),
      sessionStorage.length,
      localStorage.length,
    ].join("|")

    return btoa(fingerprint).slice(0, 32)
  }

  useEffect(() => {
    const paymentId = searchParams.get("payment_id")
    const type = searchParams.get("type")
    const amount = searchParams.get("amount")
    const currency = searchParams.get("currency")

    if (!paymentId || !amount || !currency) {
      setError("Invalid receipt access. Payment information missing.")
      setIsLoading(false)
      return
    }

    const currentFingerprint = generateBrowserFingerprint()
    const receiptKey = `receipt_${paymentId}`
    const storedReceiptAccess = localStorage.getItem(receiptKey)
    const sessionReceiptAccess = sessionStorage.getItem(receiptKey)

    if (storedReceiptAccess) {
      const accessData = JSON.parse(storedReceiptAccess)

      // Check if accessed from different browser/session
      if (accessData.fingerprint !== currentFingerprint || !sessionReceiptAccess) {
        setError(
          "Security Alert: This receipt has been accessed from another browser or session. Access denied for security reasons.",
        )
        setIsLoading(false)
        return
      }

      // Check if already viewed in this session
      if (accessData.viewed) {
        setError("This receipt has already been viewed and is no longer accessible for security reasons.")
        setIsLoading(false)
        return
      }
    }

    try {
      const storedReceiptData = localStorage.getItem("receiptData")

      if (!storedReceiptData) {
        setError("Receipt access denied. This receipt can only be viewed from the original payment browser session.")
        setIsLoading(false)
        return
      }

      let baseReceiptData = {
        receiptId: `WEB-${Date.now()}`,
        paymentId: paymentId,
        type: type || "service",
        date: new Date().toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
        }),
        time: new Date().toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        amount: amount,
        currency: currency,
        status: "Completed",
        customerName: "Customer",
        customerEmail: "customer@example.com",
        customerPhone: "Not provided",
        company: null,
        country: null,
        service: type === "meeting" ? "Meeting Schedule" : "Online Service",
        customServiceDescription: null,
        meetingDate: null,
        paymentMethod: "Online Payment",
        transactionFee: calculateTransactionFee(amount, currency),
      }

      try {
        const parsedReceiptData = JSON.parse(storedReceiptData)
        baseReceiptData = {
          ...baseReceiptData,
          ...parsedReceiptData,
          paymentId: paymentId,
          amount: amount,
          currency: currency,
          type: type || parsedReceiptData.type || "service",
        }
      } catch (parseError) {
        console.error("Error parsing stored receipt data:", parseError)
      }

      setReceiptData(baseReceiptData)
      setIsLoading(false)

      const accessData = {
        fingerprint: currentFingerprint,
        viewed: true,
        timestamp: Date.now(),
      }

      localStorage.setItem(receiptKey, JSON.stringify(accessData))
      sessionStorage.setItem(receiptKey, "accessed")

      // Remove receipt data after viewing
      localStorage.removeItem("receiptData")
    } catch (error) {
      console.error("Error loading receipt data:", error)
      setError("Failed to load receipt data. Please try again.")
      setIsLoading(false)
    }
  }, [searchParams])

  const calculateTransactionFee = (amount, currency) => {
    const numAmount = Number.parseFloat(amount) || 0
    if (currency === "USD") {
      return (numAmount * 0.029 + 0.3).toFixed(2) // PayPal fees
    } else {
      return (numAmount * 0.02).toFixed(2) // Razorpay fees
    }
  }

  const generateProfessionalPDF = () => {
    if (!receiptData) return

    setIsGeneratingPDF(true)

    try {
      downloadReceipt(receiptData)
    } catch (error) {
      console.error("PDF generation error:", error)
      alert("Failed to generate PDF. Please try again.")
    } finally {
      setIsGeneratingPDF(false)
    }
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-6">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-10 h-10 text-red-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Receipt Not Available</h1>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={() => router.push("/")}
            className="bg-gray-800 hover:bg-gray-700 text-white px-6 py-3 rounded-md font-medium"
          >
            Back to Home
          </button>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-800 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading receipt...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Payment Successful!</h1>
          <p className="text-lg text-gray-600">Your payment has been processed successfully</p>
          <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg max-w-md mx-auto">
            <p className="text-sm text-amber-800">
              <strong>Security Notice:</strong> This receipt can only be viewed once for security purposes.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-lg border-0">
              <div className="text-center p-6 border-b border-gray-200">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-2xl font-semibold text-gray-800">Payment Receipt</h2>
                    <p className="text-sm text-gray-600 mt-1">Receipt ID: {receiptData.receiptId}</p>
                  </div>
                  <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium">
                    {receiptData.status}
                  </span>
                </div>
              </div>
              <div className="p-6 space-y-8">
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <FileText className="w-5 h-5 mr-2 text-purple-600" />
                    Customer Information
                  </h3>
                  <div className="bg-gray-100 rounded-lg p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Name</p>
                      <p className="text-gray-800 font-semibold">{receiptData.customerName}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">Email</p>
                      <p className="text-gray-800 font-semibold">{receiptData.customerEmail}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">Phone</p>
                      <p className="text-gray-800 font-semibold">{receiptData.customerPhone}</p>
                    </div>
                    {receiptData.company && (
                      <div>
                        <p className="text-sm font-medium text-gray-600">Company</p>
                        <p className="text-gray-800 font-semibold">{receiptData.company}</p>
                      </div>
                    )}
                    {receiptData.country && (
                      <div>
                        <p className="text-sm font-medium text-gray-600">Country</p>
                        <p className="text-gray-800 font-semibold">{receiptData.country}</p>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Service Details</h3>
                  <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Service</p>
                        <p className="text-gray-800 font-semibold">{receiptData.service}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-600">Payment Method</p>
                        <p className="text-gray-800 font-semibold capitalize">{receiptData.paymentMethod}</p>
                      </div>
                    </div>
                    {receiptData.customServiceDescription && (
                      <div className="mt-4">
                        <p className="text-sm font-medium text-gray-600">Description</p>
                        <p className="text-gray-800">{receiptData.customServiceDescription}</p>
                      </div>
                    )}
                    {receiptData.meetingDate && (
                      <div className="mt-4 bg-purple-100 p-3 rounded-lg border border-purple-300">
                        <div className="flex items-center space-x-2">
                          <Calendar className="w-5 h-5 text-purple-600" />
                          <div>
                            <p className="text-sm font-medium text-purple-600">Scheduled Meeting</p>
                            <p className="text-purple-600 font-semibold">{receiptData.meetingDate}</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Payment Summary</h3>
                  <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Amount</span>
                        <span className="text-gray-800 font-semibold">
                          {receiptData.currency} {Number.parseFloat(receiptData.amount).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Transaction Fee</span>
                        <span className="text-gray-800">
                          {receiptData.currency} {receiptData.transactionFee}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Payment ID</span>
                        <span className="text-gray-800 font-mono text-sm">{receiptData.paymentId}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Date & Time</span>
                        <span className="text-gray-800">
                          {receiptData.date} at {receiptData.time}
                        </span>
                      </div>
                      <div className="border-t border-gray-300 pt-3">
                        <div className="flex justify-between items-center">
                          <span className="text-lg font-semibold text-gray-800">Total Paid</span>
                          <span className="text-2xl font-bold text-gray-800">
                            {receiptData.currency} {Number.parseFloat(receiptData.amount).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-100 p-4 rounded-lg border border-gray-200">
                  <div className="flex items-center space-x-2 mb-2">
                    <Mail className="w-5 h-5 text-gray-600" />
                    <p className="text-sm font-medium text-gray-800">Email Confirmation</p>
                  </div>
                  <p className="text-sm text-gray-600">
                    A confirmation email has been sent to {receiptData.customerEmail}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-lg border-0 sticky top-4">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-800">Actions</h2>
              </div>
              <div className="p-6 space-y-4">
                <button
                  onClick={generateProfessionalPDF}
                  disabled={isGeneratingPDF}
                  className="w-full bg-gray-800 hover:bg-gray-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white py-3 px-4 rounded-md font-medium flex items-center justify-center"
                >
                  <Download className="w-4 h-4 mr-2" />
                  {isGeneratingPDF ? "Generating..." : "Download PDF"}
                </button>

                <button
                  onClick={() => router.push("/")}
                  className="w-full border border-gray-300 hover:bg-gray-50 text-gray-800 py-3 px-4 rounded-md font-medium"
                >
                  Back to Home
                </button>

                <div className="pt-4 border-t border-gray-200">
                  <h4 className="font-semibold text-gray-800 mb-2">Need Help?</h4>
                  <p className="text-sm text-gray-600 mb-3">Contact us if you have any questions about your payment.</p>
                  <button
                    onClick={() => (window.location.href = "mailto:webitya@gmail.com")}
                    className="w-full border border-gray-300 hover:bg-gray-50 text-gray-800 py-2 px-4 rounded-md font-medium text-sm flex items-center justify-center"
                  >
                    <Mail className="w-4 h-4 mr-2" />
                    Contact Support
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
