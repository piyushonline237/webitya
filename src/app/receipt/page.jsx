"use client"

import { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, Download, Mail, Calendar, FileText, Share2 } from "lucide-react"
import jsPDF from "jspdf"

export default function Receipt() {
  const searchParams = useSearchParams()
  const [receiptData, setReceiptData] = useState(null)
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false)

  useEffect(() => {
    // Get receipt data from URL params and localStorage
    const paymentId = searchParams.get("payment_id")
    const type = searchParams.get("type")
    const amount = searchParams.get("amount")
    const currency = searchParams.get("currency")
    const status = searchParams.get("status") || "Completed"

    // Try to get stored form data
    const storedFormData = localStorage.getItem("paymentFormData")
    const storedPaymentDetails = localStorage.getItem("paymentDetails")

    let formData = {}
    let paymentDetails = {}

    try {
      if (storedFormData) {
        formData = JSON.parse(storedFormData)
      }
      if (storedPaymentDetails) {
        paymentDetails = JSON.parse(storedPaymentDetails)
      }
    } catch (error) {
      console.error("Error parsing stored data:", error)
    }

    // Create comprehensive receipt data
    const receiptData = {
      receiptId: `WEB-${Date.now()}`,
      paymentId: paymentId || "PAY_" + Date.now(),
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
      amount: amount || paymentDetails.amount || (type === "meeting" ? "50" : "100"),
      currency: currency || paymentDetails.currency || (type === "meeting" ? "INR" : "USD"),
      status: status,
      customerName: formData.name || "Customer",
      customerEmail: formData.email || "customer@example.com",
      customerPhone: formData.phone || "N/A",
      company: formData.company || null,
      country: formData.country || null,
      service: formData.selectedService
        ? formData.selectedService === "custom"
          ? formData.customServiceName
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
        amount || paymentDetails.amount || 100,
        currency || paymentDetails.currency || "USD",
      ),
    }

    setReceiptData(receiptData)

    // Clear stored data after use
    localStorage.removeItem("paymentFormData")
    localStorage.removeItem("paymentDetails")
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
      const doc = new jsPDF()
      const pageWidth = doc.internal.pageSize.width
      const pageHeight = doc.internal.pageSize.height

      // Colors
      const primaryColor = [31, 41, 55] // #1f2937
      const accentColor = [139, 92, 246] // #8b5cf6
      const grayColor = [107, 114, 128] // #6b7280
      const lightGrayColor = [243, 244, 246] // #f3f4f6

      // Header with company branding
      doc.setFillColor(...primaryColor)
      doc.rect(0, 0, pageWidth, 50, "F")

      doc.setTextColor(255, 255, 255)
      doc.setFontSize(28)
      doc.setFont("helvetica", "bold")
      doc.text("WEBITYA", 20, 25)

      doc.setFontSize(12)
      doc.setFont("helvetica", "normal")
      doc.text("Your Digital Partner", 20, 35)

      // Receipt title
      doc.setTextColor(...primaryColor)
      doc.setFontSize(20)
      doc.setFont("helvetica", "bold")
      doc.text("PAYMENT RECEIPT", 20, 70)

      // Receipt ID and status
      doc.setFontSize(10)
      doc.setFont("helvetica", "normal")
      doc.setTextColor(...grayColor)
      doc.text(`Receipt ID: ${receiptData.receiptId}`, 20, 80)
      doc.text(`Payment ID: ${receiptData.paymentId}`, 20, 88)

      // Status badge
      doc.setFillColor(16, 185, 129) // Green for completed
      doc.roundedRect(pageWidth - 60, 65, 40, 15, 3, 3, "F")
      doc.setTextColor(255, 255, 255)
      doc.setFontSize(10)
      doc.setFont("helvetica", "bold")
      doc.text(receiptData.status.toUpperCase(), pageWidth - 55, 75)

      // Customer information section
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

      // Service details section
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

      // Payment summary section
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

      // Total amount highlight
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

      // Footer
      yPos = pageHeight - 40
      doc.setTextColor(...grayColor)
      doc.setFontSize(9)
      doc.setFont("helvetica", "normal")
      doc.text("Thank you for your business!", 20, yPos)
      doc.text(`Generated on ${new Date().toLocaleString()}`, 20, yPos + 8)
      doc.text("This is a computer-generated receipt.", 20, yPos + 16)

      // Company contact info
      doc.text("Contact: webitya@gmail.com", pageWidth - 80, yPos)
      doc.text("Website: webitya.com", pageWidth - 80, yPos + 8)

      // Save the PDF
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
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(window.location.href)
      alert("Receipt link copied to clipboard!")
    }
  }

  if (!receiptData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading receipt...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-4xl font-bold text-foreground mb-2">Payment Successful!</h1>
          <p className="text-lg text-muted-foreground">Your payment has been processed successfully</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Receipt */}
          <div className="lg:col-span-2">
            <Card className="shadow-lg border-0 bg-card">
              <CardHeader className="text-center pb-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <CardTitle className="text-2xl text-foreground">Payment Receipt</CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">Receipt ID: {receiptData.receiptId}</p>
                  </div>
                  <Badge variant="secondary" className="bg-green-100 text-green-800 px-3 py-1">
                    {receiptData.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-8">
                {/* Customer Information */}
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center">
                    <FileText className="w-5 h-5 mr-2 text-accent" />
                    Customer Information
                  </h3>
                  <div className="bg-muted rounded-lg p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Name</p>
                      <p className="text-foreground font-semibold">{receiptData.customerName}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Email</p>
                      <p className="text-foreground font-semibold">{receiptData.customerEmail}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Phone</p>
                      <p className="text-foreground font-semibold">{receiptData.customerPhone}</p>
                    </div>
                    {receiptData.company && (
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Company</p>
                        <p className="text-foreground font-semibold">{receiptData.company}</p>
                      </div>
                    )}
                    {receiptData.country && (
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Country</p>
                        <p className="text-foreground font-semibold">{receiptData.country}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Service Details */}
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-4">Service Details</h3>
                  <div className="bg-accent/10 rounded-lg p-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Service</p>
                        <p className="text-foreground font-semibold">{receiptData.service}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Payment Method</p>
                        <p className="text-foreground font-semibold capitalize">{receiptData.paymentMethod}</p>
                      </div>
                    </div>
                    {receiptData.customServiceDescription && (
                      <div className="mt-4">
                        <p className="text-sm font-medium text-muted-foreground">Description</p>
                        <p className="text-foreground">{receiptData.customServiceDescription}</p>
                      </div>
                    )}
                    {receiptData.meetingDate && (
                      <div className="mt-4 bg-accent/20 p-3 rounded-lg">
                        <div className="flex items-center space-x-2">
                          <Calendar className="w-5 h-5 text-accent" />
                          <div>
                            <p className="text-sm font-medium text-accent">Scheduled Meeting</p>
                            <p className="text-accent font-semibold">{receiptData.meetingDate}</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Payment Summary */}
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-4">Payment Summary</h3>
                  <div className="bg-primary/5 rounded-lg p-4">
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Amount</span>
                        <span className="text-foreground font-semibold">
                          {receiptData.currency} {Number.parseFloat(receiptData.amount).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Transaction Fee</span>
                        <span className="text-foreground">
                          {receiptData.currency} {receiptData.transactionFee}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Payment ID</span>
                        <span className="text-foreground font-mono text-sm">{receiptData.paymentId}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Date & Time</span>
                        <span className="text-foreground">
                          {receiptData.date} at {receiptData.time}
                        </span>
                      </div>
                      <div className="border-t border-border pt-3">
                        <div className="flex justify-between items-center">
                          <span className="text-lg font-semibold text-foreground">Total Paid</span>
                          <span className="text-2xl font-bold text-primary">
                            {receiptData.currency} {Number.parseFloat(receiptData.amount).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Email Confirmation */}
                <div className="bg-muted p-4 rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <Mail className="w-5 h-5 text-muted-foreground" />
                    <p className="text-sm font-medium text-foreground">Email Confirmation</p>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    A confirmation email has been sent to {receiptData.customerEmail}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Actions Sidebar */}
          <div className="lg:col-span-1">
            <Card className="shadow-lg border-0 bg-card sticky top-4">
              <CardHeader>
                <CardTitle className="text-xl text-foreground">Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button
                  onClick={generateProfessionalPDF}
                  disabled={isGeneratingPDF}
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  <Download className="w-4 h-4 mr-2" />
                  {isGeneratingPDF ? "Generating..." : "Download PDF"}
                </Button>

                <Button
                  onClick={shareReceipt}
                  variant="outline"
                  className="w-full border-border hover:bg-muted bg-transparent"
                >
                  <Share2 className="w-4 h-4 mr-2" />
                  Share Receipt
                </Button>

                <Button
                  variant="outline"
                  onClick={() => (window.location.href = "/")}
                  className="w-full border-border hover:bg-muted"
                >
                  Back to Home
                </Button>

                <div className="pt-4 border-t border-border">
                  <h4 className="font-semibold text-foreground mb-2">Need Help?</h4>
                  <p className="text-sm text-muted-foreground mb-3">
                    Contact us if you have any questions about your payment.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => (window.location.href = "mailto:webitya@gmail.com")}
                    className="w-full border-border hover:bg-muted"
                  >
                    <Mail className="w-4 h-4 mr-2" />
                    Contact Support
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
