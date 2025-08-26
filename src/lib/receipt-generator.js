// Professional receipt generation utilities
import jsPDF from "jspdf"

export const generateReceiptPDF = (receiptData) => {
  const doc = new jsPDF()
  const pageWidth = doc.internal.pageSize.width
  const pageHeight = doc.internal.pageSize.height

  // Company colors
  const primaryColor = [31, 41, 55] // #1f2937
  const accentColor = [139, 92, 246] // #8b5cf6
  const successColor = [16, 185, 129] // #10b981
  const grayColor = [107, 114, 128] // #6b7280
  const lightGrayColor = [243, 244, 246] // #f3f4f6

  // Header section with branding
  doc.setFillColor(...primaryColor)
  doc.rect(0, 0, pageWidth, 60, "F")

  // Company logo area (text-based)
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(32)
  doc.setFont("helvetica", "bold")
  doc.text("WEBITYA", 20, 30)

  doc.setFontSize(14)
  doc.setFont("helvetica", "normal")
  doc.text("Your Digital Partner", 20, 42)

  // Receipt watermark
  doc.setFontSize(10)
  doc.text("OFFICIAL RECEIPT", pageWidth - 50, 25)
  doc.text(`#${receiptData.receiptId}`, pageWidth - 50, 35)

  // Main content area
  let yPosition = 80

  // Receipt title
  doc.setTextColor(...primaryColor)
  doc.setFontSize(24)
  doc.setFont("helvetica", "bold")
  doc.text("PAYMENT RECEIPT", 20, yPosition)

  // Status badge
  doc.setFillColor(...successColor)
  doc.roundedRect(pageWidth - 70, yPosition - 15, 50, 20, 5, 5, "F")
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(12)
  doc.setFont("helvetica", "bold")
  doc.text("PAID", pageWidth - 55, yPosition - 3)

  yPosition += 30

  // Customer information section
  doc.setFillColor(...lightGrayColor)
  doc.rect(20, yPosition, pageWidth - 40, 70, "F")

  doc.setTextColor(...primaryColor)
  doc.setFontSize(16)
  doc.setFont("helvetica", "bold")
  doc.text("CUSTOMER INFORMATION", 25, yPosition + 15)

  doc.setFontSize(11)
  doc.setFont("helvetica", "normal")
  doc.setTextColor(...grayColor)

  const customerDetails = [
    ["Name:", receiptData.customerName],
    ["Email:", receiptData.customerEmail],
    ["Phone:", receiptData.customerPhone],
    ...(receiptData.company ? [["Company:", receiptData.company]] : []),
    ...(receiptData.country ? [["Country:", receiptData.country]] : []),
  ]

  customerDetails.forEach(([label, value], index) => {
    const lineY = yPosition + 25 + index * 10
    doc.text(label, 25, lineY)
    doc.setTextColor(...primaryColor)
    doc.setFont("helvetica", "bold")
    doc.text(value, 80, lineY)
    doc.setTextColor(...grayColor)
    doc.setFont("helvetica", "normal")
  })

  yPosition += 90

  // Service details section
  doc.setFillColor(...lightGrayColor)
  const serviceHeight = receiptData.meetingDate ? 80 : 60
  doc.rect(20, yPosition, pageWidth - 40, serviceHeight, "F")

  doc.setTextColor(...primaryColor)
  doc.setFontSize(16)
  doc.setFont("helvetica", "bold")
  doc.text("SERVICE DETAILS", 25, yPosition + 15)

  doc.setFontSize(11)
  doc.setFont("helvetica", "normal")
  doc.setTextColor(...grayColor)

  const serviceDetails = [
    ["Service:", receiptData.service],
    ...(receiptData.customServiceDescription ? [["Description:", receiptData.customServiceDescription]] : []),
    ...(receiptData.meetingDate ? [["Meeting:", receiptData.meetingDate]] : []),
    ["Payment Method:", receiptData.paymentMethod],
    ["Transaction Date:", `${receiptData.date} ${receiptData.time}`],
  ]

  serviceDetails.forEach(([label, value], index) => {
    const lineY = yPosition + 25 + index * 10
    doc.text(label, 25, lineY)
    doc.setTextColor(...primaryColor)
    doc.setFont("helvetica", "bold")
    doc.text(value, 80, lineY)
    doc.setTextColor(...grayColor)
    doc.setFont("helvetica", "normal")
  })

  yPosition += serviceHeight + 20

  // Payment summary section
  doc.setFillColor(...accentColor)
  doc.rect(20, yPosition, pageWidth - 40, 60, "F")

  doc.setTextColor(255, 255, 255)
  doc.setFontSize(16)
  doc.setFont("helvetica", "bold")
  doc.text("PAYMENT SUMMARY", 25, yPosition + 15)

  doc.setFontSize(12)
  doc.setFont("helvetica", "normal")

  const paymentSummary = [
    ["Subtotal:", `${receiptData.currency} ${Number.parseFloat(receiptData.amount).toFixed(2)}`],
    ["Transaction Fee:", `${receiptData.currency} ${receiptData.transactionFee}`],
    ["Payment ID:", receiptData.paymentId],
  ]

  paymentSummary.forEach(([label, value], index) => {
    const lineY = yPosition + 25 + index * 10
    doc.text(label, 25, lineY)
    doc.text(value, 120, lineY)
  })

  yPosition += 80

  // Total amount highlight
  doc.setFillColor(...primaryColor)
  doc.rect(20, yPosition, pageWidth - 40, 30, "F")

  doc.setTextColor(255, 255, 255)
  doc.setFontSize(18)
  doc.setFont("helvetica", "bold")
  doc.text("TOTAL AMOUNT PAID:", 25, yPosition + 20)

  doc.setFontSize(24)
  doc.text(
    `${receiptData.currency} ${Number.parseFloat(receiptData.amount).toLocaleString()}`,
    pageWidth - 100,
    yPosition + 20,
  )

  yPosition += 50 // Move past the total amount section

  // Footer section - ensure proper spacing from content above
  doc.setTextColor(...grayColor)
  doc.setFontSize(10)
  doc.setFont("helvetica", "normal")

  doc.text("Thank you for choosing Webitya!", 20, yPosition)
  doc.text(`Receipt generated on: ${new Date().toLocaleString()}`, 20, yPosition + 10)
  doc.text("This is a computer-generated receipt and does not require a signature.", 20, yPosition + 20)

  // Contact information
  doc.text("Questions? Contact us:", pageWidth - 80, yPosition)
  doc.text("Email: webitya@gmail.com", pageWidth - 80, yPosition + 10)
  doc.text("Website: webitya.com", pageWidth - 80, yPosition + 20)

  return doc
}

export const downloadReceipt = (receiptData) => {
  const doc = generateReceiptPDF(receiptData)
  doc.save(`Webitya-Receipt-${receiptData.receiptId}.pdf`)
}

export const emailReceipt = async (receiptData, emailAddress) => {
  // This would integrate with your email service
  // For now, we'll just generate and download
  const doc = generateReceiptPDF(receiptData)
  const pdfBlob = doc.output("blob")

  // In a real implementation, you'd send this blob via email
  console.log("Receipt generated for email:", emailAddress)
  return pdfBlob
}
