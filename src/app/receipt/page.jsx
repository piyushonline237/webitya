"use client"

import { useEffect, useState } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { CheckCircle, Download, Mail, Calendar, FileText, Share2, AlertCircle } from "lucide-react"
import jsPDF from "jspdf"

export default function Receipt() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [receiptData, setReceiptData] = useState(null)
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const paymentId = searchParams.get("payment_id")
    const type = searchParams.get("type")
    const amount = searchParams.get("amount")
    const currency = searchParams.get("currency")
    const status = searchParams.get("status")

    // If payment_id, amount, and currency are present, consider it a valid receipt request
    if (!paymentId || !amount || !currency) {
      setError("Invalid receipt access. Payment information missing.")
      setIsLoading(false)
      return
    }

    if (status && status !== "success") {
      setError("Invalid receipt access. Payment not confirmed.")
      setIsLoading(false)
      return
    }

    try {
      const storedFormData = localStorage.getItem("paymentFormData")
      const storedPaymentDetails = localStorage.getItem("paymentDetails")

      let formData = {}
      let paymentDetails = {}

      if (storedFormData) {
        formData = JSON.parse(storedFormData)
      }
      if (storedPaymentDetails) {
        paymentDetails = JSON.parse(storedPaymentDetails)
      }

      if (!formData.name || !formData.email) {
        setError("Receipt data not found. Please complete payment again.")
        setIsLoading(false)
        return
      }

      const receiptData = {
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
        amount: amount || paymentDetails.amount || "0",
        currency: currency || paymentDetails.currency || "USD",
        status: "Completed",
        customerName: formData.name,
        customerEmail: formData.email,
        customerPhone: formData.phone || "Not provided",
        company: formData.company || null,
        country: formData.country || null,
        service: formData.selectedService
          ? formData.selectedService === "custom"
            ? formData.customServiceName || "Custom Service"
            : formData.selectedService.replace("-", " ").replace(/\b\w/g, (l) => l.toUpperCase())
          : type === "meeting"
            ? "Meeting Schedule"
            : "Online Service",
        customServiceDescription: formData.customServiceDescription || null,
        meetingDate:
          formData.selectedDate && formData.selectedTime
            ? `${new Date(formData.selectedDate).toDateString()} at ${formData.selectedTime}`
            : null,
        paymentMethod: formData.paymentMethod || "Online Payment",
        transactionFee: calculateTransactionFee(
          amount || paymentDetails.amount || 0,
          currency || paymentDetails.currency || "USD",
        ),
      }

      setReceiptData(receiptData)
      setIsLoading(false)

      localStorage.removeItem("paymentFormData")
      localStorage.removeItem("paymentDetails")
    } catch (error) {
      console.error("Error loading receipt data:", error)
      setError("Failed to load receipt data. Please try again.")
      setIsLoading(false)
    }
  }, [])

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
      const doc = new jsPDF()
      const pageWidth = doc.internal.pageSize.width
      const pageHeight = doc.internal.pageSize.height

      const primaryColor = [31, 41, 55] // #1f2937
      const accentColor = [139, 92, 246] // #8b5cf6
      const grayColor = [107, 114, 128] // #6b7280
      const lightGrayColor = [243, 244, 246] // #f3f4f6

      doc.setFillColor(...primaryColor)
      doc.rect(0, 0, pageWidth, 50, "F")

      doc.setTextColor(255, 255, 255)
      doc.setFontSize(28)
      doc.setFont("helvetica", "bold")
      doc.text("WEBITYA", 20, 25)

      doc.setFontSize(12)
      doc.setFont("helvetica", "normal")
      doc.text("Your Digital Partner", 20, 35)

      doc.setTextColor(...primaryColor)
      doc.setFontSize(20)
      doc.setFont("helvetica", "bold")
      doc.text("PAYMENT RECEIPT", 20, 70)

      doc.setFontSize(10)
      doc.setFont("helvetica", "normal")
      doc.setTextColor(...grayColor)
      doc.text(`Receipt ID: ${receiptData.receiptId}`, 20, 80)
      doc.text(`Payment ID: ${receiptData.paymentId}`, 20, 88)

      doc.setFillColor(16, 185, 129) // Green for completed
      doc.roundedRect(pageWidth - 60, 65, 40, 15, 3, 3, "F")
      doc.setTextColor(255, 255, 255)
      doc.setFontSize(10)
      doc.setFont("helvetica", "bold")
      doc.text(receiptData.status.toUpperCase(), pageWidth - 55, 75)

      let yPos = 110
      doc.setFillColor(...lightGrayColor)
      doc.rect(20, yPos, pageWidth - 40, 60, "F")

      doc.setTextColor(...primaryColor)
      doc.setFontSize(14)
      doc.setFont("helvetica", "bold")
      doc.text("CUSTOMER INFORMATION", 25, yPos + 15)

      doc.setFontSize(10)
      doc.setFont("helvetica", "normal")
      doc.setTextColor(...grayColor)

      const customerInfo = [
        [`Name:`, receiptData.customerName],
        [`Email:`, receiptData.customerEmail],
        [`Phone:`, receiptData.customerPhone],
        ...(receiptData.company ? [["Company:", receiptData.company]] : []),
        ...(receiptData.country ? [["Country:", receiptData.country]] : []),
      ]

      customerInfo.forEach(([label, value], index) => {
        const lineY = yPos + 25 + index * 8
        doc.text(label, 25, lineY)
        doc.setTextColor(...primaryColor)
        doc.text(value, 70, lineY)
        doc.setTextColor(...grayColor)
      })

      yPos += 80
      doc.setFillColor(...lightGrayColor)
      doc.rect(20, yPos, pageWidth - 40, receiptData.meetingDate ? 50 : 40, "F")

      doc.setTextColor(...primaryColor)
      doc.setFontSize(14)
      doc.setFont("helvetica", "bold")
      doc.text("SERVICE DETAILS", 25, yPos + 15)

      doc.setFontSize(10)
      doc.setFont("helvetica", "normal")
      doc.setTextColor(...grayColor)

      const serviceInfo = [
        [`Service:`, receiptData.service],
        ...(receiptData.customServiceDescription ? [["Description:", receiptData.customServiceDescription]] : []),
        ...(receiptData.meetingDate ? [["Meeting Date:", receiptData.meetingDate]] : []),
        [`Payment Method:`, receiptData.paymentMethod],
      ]

      serviceInfo.forEach(([label, value], index) => {
        const lineY = yPos + 25 + index * 8
        doc.text(label, 25, lineY)
        doc.setTextColor(...primaryColor)
        doc.text(value, 70, lineY)
        doc.setTextColor(...grayColor)
      })

      yPos += receiptData.meetingDate ? 70 : 60
      doc.setFillColor(...accentColor)
      doc.rect(20, yPos, pageWidth - 40, 50, "F")

      doc.setTextColor(255, 255, 255)
      doc.setFontSize(14)
      doc.setFont("helvetica", "bold")
      doc.text("PAYMENT SUMMARY", 25, yPos + 15)

      doc.setFontSize(10)
      doc.setFont("helvetica", "normal")

      const paymentInfo = [
        [`Amount:`, `${receiptData.currency} ${Number.parseFloat(receiptData.amount).toLocaleString()}`],
        [`Transaction Fee:`, `${receiptData.currency} ${receiptData.transactionFee}`],
        [`Date & Time:`, `${receiptData.date} at ${receiptData.time}`],
      ]

      paymentInfo.forEach(([label, value], index) => {
        const lineY = yPos + 25 + index * 8
        doc.text(label, 25, lineY)
        doc.text(value, 70, lineY)
      })

      yPos += 60
      doc.setFillColor(...primaryColor)
      doc.rect(20, yPos, pageWidth - 40, 25, "F")

      doc.setTextColor(255, 255, 255)
      doc.setFontSize(16)
      doc.setFont("helvetica", "bold")
      doc.text("TOTAL PAID:", 25, yPos + 15)
      doc.setFontSize(18)
      doc.text(
        `${receiptData.currency} ${Number.parseFloat(receiptData.amount).toLocaleString()}`,
        pageWidth - 80,
        yPos + 15,
      )

      yPos = pageHeight - 40
      doc.setTextColor(...grayColor)
      doc.setFontSize(9)
      doc.setFont("helvetica", "normal")
      doc.text("Thank you for your business!", 20, yPos)
      doc.text(`Generated on ${new Date().toLocaleString()}`, 20, yPos + 8)
      doc.text("This is a computer-generated receipt.", 20, yPos + 16)

      doc.text("Contact: webitya@gmail.com", pageWidth - 80, yPos)
      doc.text("Website: webitya.com", pageWidth - 80, yPos + 8)

      doc.save(`Webitya-Receipt-${receiptData.receiptId}.pdf`)
    } catch (error) {
      console.error("PDF generation error:", error)
      alert("Failed to generate PDF. Please try again.")
    } finally {
      setIsGeneratingPDF(false)
    }
  }

  const shareReceipt = async () => {
    if (navigator.share && receiptData) {
      try {
        await navigator.share({
          title: "Payment Receipt - Webitya",
          text: `Payment receipt for ${receiptData.service} - ${receiptData.currency} ${receiptData.amount}`,
          url: window.location.href,
        })
      } catch (error) {
        console.log("Error sharing:", error)
      }
    } else {
      navigator.clipboard.writeText(window.location.href)
      alert("Receipt link copied to clipboard!")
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
                  onClick={shareReceipt}
                  className="w-full border border-gray-300 hover:bg-gray-50 bg-white text-gray-800 py-3 px-4 rounded-md font-medium flex items-center justify-center"
                >
                  <Share2 className="w-4 h-4 mr-2" />
                  Share Receipt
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
