"use client"

import { useState } from "react"
import Script from "next/script"
import { CheckCircle, User, CalendarIcon, CreditCard, ArrowLeft, ArrowRight } from "lucide-react"
import { FaPaypal } from "react-icons/fa"
import { SiRazorpay } from "react-icons/si"
import Footer from "@/components/FooterEl"

const countries = [
  "United States",
  "Canada",
  "United Kingdom",
  "Australia",
  "Germany",
  "France",
  "India",
  "Japan",
  "Brazil",
  "Mexico",
]

const timeSlots = [
  "09:00 AM",
  "10:00 AM",
  "11:00 AM",
  "12:00 PM",
  "01:00 PM",
  "02:00 PM",
  "03:00 PM",
  "04:00 PM",
  "05:00 PM",
]

export default function ScheduleMeeting() {
  const [currentStep, setCurrentStep] = useState(1)
  const [formData, setFormData] = useState({
    name: "",
    company: "",
    email: "",
    phone: "",
    country: "",
    selectedDate: null,
    selectedTime: "",
    paymentMethod: "",
  })
  const [isLoading, setIsLoading] = useState(false)
  const [selectedMonth, setSelectedMonth] = useState(new Date())

  const updateFormData = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const isStep1Valid = () => {
    return formData.name && formData.company && formData.email && formData.phone && formData.country
  }

  const isStep2Valid = () => {
    return formData.selectedDate && formData.selectedTime
  }

  const getMinDate = () => {
    const today = new Date()
    today.setDate(today.getDate() + 2) // Minimum 2 days from today
    return today
  }

  const isDateDisabled = (date) => {
    return date < getMinDate()
  }

  const generateCalendarDays = () => {
    const year = selectedMonth.getFullYear()
    const month = selectedMonth.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const startDate = new Date(firstDay)
    startDate.setDate(startDate.getDate() - firstDay.getDay())

    const days = []
    const currentDate = new Date(startDate)

    for (let i = 0; i < 42; i++) {
      days.push(new Date(currentDate))
      currentDate.setDate(currentDate.getDate() + 1)
    }

    return days
  }

  const handlePayment = async () => {
    setIsLoading(true)

    try {
      if (formData.paymentMethod === "razorpay") {
        await handleRazorpayPayment()
      } else if (formData.paymentMethod === "paypal") {
        await handlePayPalPayment()
      }
    } catch (error) {
      console.error("Payment error:", error)
      alert("Payment failed. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleRazorpayPayment = async () => {
    const razorpayKey = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID
    if (!razorpayKey) {
      console.error("[v0] Razorpay key not found")
      alert("Payment configuration error. Please contact support.")
      return
    }

    try {
      const orderResponse = await fetch("/api/create-razorpay-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: 100, // ₹50 in paise
          currency: "INR",
          receipt: `meeting_${Date.now()}`,
        }),
      })

      if (!orderResponse.ok) {
        throw new Error("Failed to create order")
      }

      const { order } = await orderResponse.json()
      console.log("[v0] Meeting order created:", order)

      const options = {
        key: razorpayKey,
        amount: order.amount,
        currency: order.currency,
        name: "Webitya",
        description: "Meeting Schedule Payment",
        order_id: order.id,
        handler: async (response) => {
          try {
            console.log("[v0] Meeting payment response:", response)

            const verifyResponse = await fetch("/api/verify-razorpay-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                userDetails: formData,
                paymentDetails: {
                  amount: 1,
                  currency: "INR",
                  service: "Meeting Schedule",
                  meetingDate: `${formData.selectedDate?.toDateString()} at ${formData.selectedTime}`,
                },
              }),
            })

            if (!verifyResponse.ok) {
              throw new Error("Verification request failed")
            }

            const result = await verifyResponse.json()
            console.log("[v0] Meeting verification result:", result)

            if (result.success && result.verified) {
              const receiptData = {
                payment_id: response.razorpay_payment_id,
                order_id: response.razorpay_order_id,
                type: "meeting",
                amount: 1,
                currency: "INR",
                service: "Meeting Schedule",
                customerName: formData.name,
                customerEmail: formData.email,
                customerPhone: formData.phone,
                paymentMethod: "Razorpay",
                meetingDate: `${formData.selectedDate?.toDateString()} at ${formData.selectedTime}`,
                timestamp: new Date().toISOString(),
              }

              localStorage.setItem("receiptData", JSON.stringify(receiptData))
              console.log("[v0] Meeting payment successful, redirecting to receipt")

              window.location.href = `/receipt?payment_id=${response.razorpay_payment_id}&type=meeting&amount=50&currency=INR`
            } else {
              throw new Error(result.error || "Payment verification failed")
            }
          } catch (error) {
            console.error("[v0] Meeting payment verification error:", error)
            alert("Payment verification failed. Please contact support.")
            setIsLoading(false)
          }
        },
        prefill: {
          name: formData.name,
          email: formData.email,
          contact: formData.phone,
        },
        modal: {
          ondismiss: () => {
            console.log("[v0] Meeting payment modal dismissed")
            setIsLoading(false)
          },
        },
      }

      if (window.Razorpay) {
        const rzp = new window.Razorpay(options)
        rzp.open()
      } else {
        throw new Error("Razorpay not loaded")
      }
    } catch (error) {
      console.error("[v0] Meeting Razorpay payment error:", error)
      alert("Payment initialization failed. Please try again.")
      setIsLoading(false)
    }
  }

  const handlePayPalPayment = async () => {
    try {
      const orderResponse = await fetch("/api/create-paypal-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: 1, // $10 USD
          currency: "USD",
        }),
      })

      if (!orderResponse.ok) {
        throw new Error("Failed to create PayPal order")
      }

      const { order } = await orderResponse.json()
      console.log("[v0] Meeting PayPal order created:", order)

      const approveLink = order.links?.find((link) => link.rel === "approve")
      if (approveLink) {
        window.location.href = approveLink.href
      } else {
        throw new Error("PayPal approval link not found")
      }
    } catch (error) {
      console.error("[v0] Meeting PayPal payment error:", error)
      alert("PayPal payment initialization failed. Please try again.")
      setIsLoading(false)
    }
  }

  const ProgressIndicator = () => (
    <div className="flex items-center justify-center mb-8">
      {[1, 2, 3].map((step) => (
        <div key={step} className="flex items-center">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium ${
              currentStep >= step ? "bg-gray-800 text-white" : "bg-gray-200 text-gray-600"
            }`}
          >
            {currentStep > step ? <CheckCircle className="w-5 h-5" /> : step}
          </div>
          {step < 3 && <div className={`w-16 h-1 mx-2 ${currentStep > step ? "bg-gray-800" : "bg-gray-200"}`} />}
        </div>
      ))}
    </div>
  )

  const StepHeader = ({ icon: Icon, title, description }) => (
    <div className="text-center mb-8">
      <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
        <Icon className="w-8 h-8 text-purple-600" />
      </div>
      <h2 className="text-2xl font-bold text-gray-800 mb-2">{title}</h2>
      <p className="text-gray-600">{description}</p>
    </div>
  )

  return (
 <>
 
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="lazyOnload"
        onLoad={() => console.log("[v0] Razorpay script loaded")}
        onError={() => console.error("[v0] Razorpay script failed to load")}
      />

      <div className="min-h-screen bg-gray-50 py-12 px-4">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-gray-800 mb-4">Schedule a Meeting</h1>
            <p className="text-lg text-gray-600">Book your consultation with our experts</p>
          </div>

          <ProgressIndicator />

          <div className="bg-white rounded-lg shadow-lg border-0">
            <div className="p-8">
              {currentStep === 1 && (
                <div>
                  <StepHeader
                    icon={User}
                    title="Your Information"
                    description="Tell us about yourself and your business"
                  />

                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label htmlFor="name" className="block text-sm font-medium text-gray-800 mb-2">
                          Full Name *
                        </label>
                        <input
                          id="name"
                          type="text"
                          value={formData.name}
                          onChange={(e) => updateFormData("name", e.target.value)}
                          className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                          placeholder="Enter your full name"
                        />
                      </div>
                      <div>
                        <label htmlFor="company" className="block text-sm font-medium text-gray-800 mb-2">
                          Company Name *
                        </label>
                        <input
                          id="company"
                          type="text"
                          value={formData.company}
                          onChange={(e) => updateFormData("company", e.target.value)}
                          className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                          placeholder="Enter your company name"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="email" className="block text-sm font-medium text-gray-800 mb-2">
                        Business Email *
                      </label>
                      <input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => updateFormData("email", e.target.value)}
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        placeholder="Enter your business email"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label htmlFor="phone" className="block text-sm font-medium text-gray-800 mb-2">
                          Phone Number *
                        </label>
                        <input
                          id="phone"
                          type="tel"
                          value={formData.phone}
                          onChange={(e) => updateFormData("phone", e.target.value)}
                          className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                          placeholder="Enter your phone number"
                        />
                      </div>
                      <div>
                        <label htmlFor="country" className="block text-sm font-medium text-gray-800 mb-2">
                          Country *
                        </label>
                        <select
                          id="country"
                          value={formData.country}
                          onChange={(e) => updateFormData("country", e.target.value)}
                          className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        >
                          <option value="">Select your country</option>
                          {countries.map((country) => (
                            <option key={country} value={country}>
                              {country}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end mt-8">
                    <button
                      onClick={() => setCurrentStep(2)}
                      disabled={!isStep1Valid()}
                      className="bg-gray-800 hover:bg-gray-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white px-8 py-3 rounded-md font-medium flex items-center"
                    >
                      Next Step <ArrowRight className="w-4 h-4 ml-2" />
                    </button>
                  </div>
                </div>
              )}

              {currentStep === 2 && (
                <div>
                  <StepHeader
                    icon={CalendarIcon}
                    title="Select Date & Time"
                    description="Choose your preferred meeting date and time"
                  />

                  <div className="space-y-8">
                    <div>
                      <label className="block text-sm font-medium text-gray-800 mb-4">Select Date *</label>
                      <div className="flex justify-center">
                        <div className="bg-white border border-gray-300 rounded-md p-4">
                          <div className="flex items-center justify-between mb-4">
                            <button
                              onClick={() =>
                                setSelectedMonth(new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() - 1))
                              }
                              className="p-2 hover:bg-gray-100 rounded-md"
                            >
                              <ArrowLeft className="w-4 h-4" />
                            </button>
                            <h3 className="text-lg font-semibold">
                              {selectedMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                            </h3>
                            <button
                              onClick={() =>
                                setSelectedMonth(new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1))
                              }
                              className="p-2 hover:bg-gray-100 rounded-md"
                            >
                              <ArrowRight className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="grid grid-cols-7 gap-1 mb-2">
                            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                              <div key={day} className="p-2 text-center text-sm font-medium text-gray-600">
                                {day}
                              </div>
                            ))}
                          </div>

                          <div className="grid grid-cols-7 gap-1">
                            {generateCalendarDays().map((date, index) => {
                              const isCurrentMonth = date.getMonth() === selectedMonth.getMonth()
                              const isSelected =
                                formData.selectedDate && date.toDateString() === formData.selectedDate.toDateString()
                              const isDisabled = isDateDisabled(date)

                              return (
                                <button
                                  key={index}
                                  onClick={() => !isDisabled && isCurrentMonth && updateFormData("selectedDate", date)}
                                  disabled={isDisabled || !isCurrentMonth}
                                  className={`p-2 text-sm rounded-md ${
                                    isSelected
                                      ? "bg-purple-600 text-white"
                                      : isDisabled || !isCurrentMonth
                                        ? "text-gray-400 cursor-not-allowed"
                                        : "hover:bg-gray-100 text-gray-800"
                                  }`}
                                >
                                  {date.getDate()}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      </div>
                    </div>

                    {formData.selectedDate && (
                      <div>
                        <label className="block text-sm font-medium text-gray-800 mb-4">Select Time *</label>
                        <div className="grid grid-cols-3 gap-3">
                          {timeSlots.map((time) => (
                            <button
                              key={time}
                              onClick={() => updateFormData("selectedTime", time)}
                              className={`p-3 rounded-md border font-medium ${
                                formData.selectedTime === time
                                  ? "bg-purple-600 text-white border-purple-600"
                                  : "bg-white hover:bg-gray-50 border-gray-300 text-gray-800"
                              }`}
                            >
                              {time}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {formData.selectedDate && formData.selectedTime && (
                      <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                        <p className="text-sm font-medium text-gray-800">Selected Meeting:</p>
                        <p className="text-purple-600 font-semibold">
                          {formData.selectedDate.toDateString()} at {formData.selectedTime}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-between mt-8">
                    <button
                      onClick={() => setCurrentStep(1)}
                      className="border border-gray-300 hover:bg-gray-50 text-gray-800 px-8 py-3 rounded-md font-medium flex items-center"
                    >
                      <ArrowLeft className="w-4 h-4 mr-2" /> Back
                    </button>
                    <button
                      onClick={() => setCurrentStep(3)}
                      disabled={!isStep2Valid()}
                      className="bg-gray-800 hover:bg-gray-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white px-8 py-3 rounded-md font-medium flex items-center"
                    >
                      Continue to Payment <ArrowRight className="w-4 h-4 ml-2" />
                    </button>
                  </div>
                </div>
              )}

              {currentStep === 3 && (
                <div>
                  <StepHeader icon={CreditCard} title="Payment" description="Complete your meeting booking" />

                  <div className="space-y-6">
                    <div className="bg-gray-100 p-6 rounded-lg">
                      <h3 className="font-semibold text-gray-800 mb-4">Meeting Summary</h3>
                      <div className="space-y-2 text-sm">
                        <p>
                          <span className="font-medium">Name:</span> {formData.name}
                        </p>
                        <p>
                          <span className="font-medium">Company:</span> {formData.company}
                        </p>
                        <p>
                          <span className="font-medium">Date:</span> {formData.selectedDate?.toDateString()}
                        </p>
                        <p>
                          <span className="font-medium">Time:</span> {formData.selectedTime}
                        </p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-800 mb-4">Select Payment Method *</label>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <button
                          onClick={() => updateFormData("paymentMethod", "razorpay")}
                          className={`p-6 rounded-lg border-2 flex flex-col items-center space-y-2 ${
                            formData.paymentMethod === "razorpay"
                              ? "border-gray-800 bg-gray-800 text-white"
                              : "border-gray-300 bg-white hover:bg-gray-50 text-gray-800"
                          }`}
                        >
                          <SiRazorpay className="w-8 h-8" />
                          <div className="text-center">
                            <p className="font-semibold">Razorpay</p>
                            {/* <p className="text-sm opacity-80">₹50 INR</p> */}
                          </div>
                        </button>

                        <button
                          onClick={() => updateFormData("paymentMethod", "paypal")}
                          className={`p-6 rounded-lg border-2 flex flex-col items-center space-y-2 ${
                            formData.paymentMethod === "paypal"
                              ? "border-gray-800 bg-gray-800 text-white"
                              : "border-gray-300 bg-white hover:bg-gray-50 text-gray-800"
                          }`}
                        >
                          <FaPaypal className="w-8 h-8" />
                          <div className="text-center">
                            <p className="font-semibold">PayPal</p>
                            {/* <p className="text-sm opacity-80">$10 USD</p> */}
                          </div>
                        </button>
                      </div>
                    </div>

                    <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                      <p className="text-xs text-gray-600 text-center">
                        🔒 Your payment information is secure and encrypted
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-between mt-8">
                    <button
                      onClick={() => setCurrentStep(2)}
                      className="border border-gray-300 hover:bg-gray-50 text-gray-800 px-8 py-3 rounded-md font-medium flex items-center"
                    >
                      <ArrowLeft className="w-4 h-4 mr-2" /> Back
                    </button>
                    <button
                      onClick={handlePayment}
                      disabled={!formData.paymentMethod || isLoading}
                      className="bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white px-8 py-3 rounded-md font-medium"
                    >
                      {isLoading ? "Processing..." : "Pay Now"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <Footer/>
    </>
 </>
  )
}
