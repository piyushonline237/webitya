"use client"

import { useState } from "react"
import { CreditCard, DollarSign, IndianRupee, Globe, Zap } from "lucide-react"
import { FaPaypal } from "react-icons/fa"
import { SiRazorpay } from "react-icons/si"

const predefinedServices = [
  { id: "web-development", name: "Web Development", priceINR: 25000, priceUSD: 300 },
  { id: "mobile-app", name: "Mobile App Development", priceINR: 50000, priceUSD: 600 },
  { id: "ui-ux-design", name: "UI/UX Design", priceINR: 15000, priceUSD: 180 },
  { id: "digital-marketing", name: "Digital Marketing", priceINR: 20000, priceUSD: 240 },
  { id: "seo-services", name: "SEO Services", priceINR: 12000, priceUSD: 145 },
  { id: "consultation", name: "Business Consultation", priceINR: 5000, priceUSD: 60 },
  { id: "custom", name: "Custom Service", priceINR: 0, priceUSD: 0 },
]

export default function PayOnline() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    selectedService: "",
    customServiceName: "",
    customServiceDescription: "",
    paymentMethod: "",
    customAmount: "",
  })
  const [isLoading, setIsLoading] = useState(false)

  const updateFormData = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const getSelectedServiceData = () => {
    return predefinedServices.find((service) => service.id === formData.selectedService)
  }

  const getCurrentPrice = () => {
    const serviceData = getSelectedServiceData()
    if (!serviceData) return { amount: 0, currency: "INR" }

    if (formData.selectedService === "custom") {
      const customAmount = Number.parseFloat(formData.customAmount) || 0
      return {
        amount: customAmount,
        currency: formData.paymentMethod === "paypal" ? "USD" : "INR",
      }
    }

    return {
      amount: formData.paymentMethod === "paypal" ? serviceData.priceUSD : serviceData.priceINR,
      currency: formData.paymentMethod === "paypal" ? "USD" : "INR",
    }
  }

  const isFormValid = () => {
    const basicValid =
      formData.name && formData.email && formData.phone && formData.selectedService && formData.paymentMethod

    if (formData.selectedService === "custom") {
      return (
        basicValid &&
        formData.customServiceName &&
        formData.customAmount &&
        Number.parseFloat(formData.customAmount) > 0
      )
    }

    return basicValid
  }

  const handlePayment = async () => {
    if (!isFormValid()) return

    setIsLoading(true)
    const priceData = getCurrentPrice()

    try {
      if (formData.paymentMethod === "razorpay") {
        await handleRazorpayPayment(priceData)
      } else if (formData.paymentMethod === "paypal") {
        await handlePayPalPayment(priceData)
      }
    } catch (error) {
      console.error("Payment error:", error)
      alert("Payment failed. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleRazorpayPayment = async (priceData) => {
    // Create Razorpay order
    const orderResponse = await fetch("/api/create-razorpay-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: priceData.amount,
        currency: priceData.currency,
        receipt: `payment_${Date.now()}`,
      }),
    })

    const { order } = await orderResponse.json()

    // Initialize Razorpay
    const options = {
      key: "rzp_live_R6NNxjOWTpFlM1",
      amount: order.amount,
      currency: order.currency,
      name: "Webitya",
      description: getSelectedServiceData()?.name || formData.customServiceName,
      order_id: order.id,
      handler: async (response) => {
        // Verify payment
        const verifyResponse = await fetch("/api/verify-razorpay-payment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            userDetails: formData,
            paymentDetails: {
              amount: priceData.amount,
              currency: priceData.currency,
              service: getSelectedServiceData()?.name || formData.customServiceName,
              customService: formData.selectedService === "custom" ? formData.customServiceDescription : null,
            },
          }),
        })

        const result = await verifyResponse.json()
        if (result.success) {
          window.location.href = `/receipt?payment_id=${response.razorpay_payment_id}&type=service&amount=${priceData.amount}&currency=${priceData.currency}`
        }
      },
      prefill: {
        name: formData.name,
        email: formData.email,
        contact: formData.phone,
      },
    }

    const rzp = new window.Razorpay(options)
    rzp.open()
  }

  const handlePayPalPayment = async (priceData) => {
    // Create PayPal order
    const orderResponse = await fetch("/api/create-paypal-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: priceData.amount,
        currency: priceData.currency,
      }),
    })

    const { order } = await orderResponse.json()

    // Store form data for later use
    localStorage.setItem("paymentFormData", JSON.stringify(formData))
    localStorage.setItem("paymentDetails", JSON.stringify(priceData))

    // Redirect to PayPal for payment
    window.location.href = order.links.find((link) => link.rel === "approve").href
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CreditCard className="w-8 h-8 text-purple-600" />
          </div>
          <h1 className="text-4xl font-bold text-gray-800 mb-4">Pay Online</h1>
          <p className="text-lg text-gray-600">Secure payment for our services</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Form */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-lg border-0">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-800">Payment Details</h2>
              </div>
              <div className="p-6 space-y-6">
                {/* Personal Information */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Personal Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                      <label htmlFor="email" className="block text-sm font-medium text-gray-800 mb-2">
                        Email Address *
                      </label>
                      <input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => updateFormData("email", e.target.value)}
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        placeholder="Enter your email"
                      />
                    </div>
                  </div>
                  <div className="mt-4">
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
                </div>

                {/* Service Selection */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Select Service</h3>
                  <select
                    value={formData.selectedService}
                    onChange={(e) => updateFormData("selectedService", e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  >
                    <option value="">Choose a service</option>
                    {predefinedServices.map((service) => (
                      <option key={service.id} value={service.id}>
                        {service.name}{" "}
                        {service.id !== "custom" && `- ₹${service.priceINR.toLocaleString()} / $${service.priceUSD}`}
                      </option>
                    ))}
                  </select>

                  {/* Custom Service Fields */}
                  {formData.selectedService === "custom" && (
                    <div className="mt-4 space-y-4">
                      <div>
                        <label htmlFor="customServiceName" className="block text-sm font-medium text-gray-800 mb-2">
                          Custom Service Name *
                        </label>
                        <input
                          id="customServiceName"
                          type="text"
                          value={formData.customServiceName}
                          onChange={(e) => updateFormData("customServiceName", e.target.value)}
                          className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                          placeholder="Enter service name"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="customServiceDescription"
                          className="block text-sm font-medium text-gray-800 mb-2"
                        >
                          Service Description
                        </label>
                        <textarea
                          id="customServiceDescription"
                          value={formData.customServiceDescription}
                          onChange={(e) => updateFormData("customServiceDescription", e.target.value)}
                          className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                          placeholder="Describe your custom service requirements"
                          rows={3}
                        />
                      </div>
                      <div>
                        <label htmlFor="customAmount" className="block text-sm font-medium text-gray-800 mb-2">
                          Amount *
                        </label>
                        <input
                          id="customAmount"
                          type="number"
                          value={formData.customAmount}
                          onChange={(e) => updateFormData("customAmount", e.target.value)}
                          className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                          placeholder="Enter amount"
                          min="1"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Payment Method */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Payment Method</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="flex items-center space-x-3 cursor-pointer p-4 border border-gray-300 rounded-lg hover:bg-gray-50">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="razorpay"
                        checked={formData.paymentMethod === "razorpay"}
                        onChange={(e) => updateFormData("paymentMethod", e.target.value)}
                        className="w-4 h-4 text-purple-600 focus:ring-purple-500"
                      />
                      <SiRazorpay className="w-8 h-8 text-blue-600" />
                      <div>
                        <p className="font-semibold text-gray-800">Razorpay</p>
                        <p className="text-sm text-gray-600 flex items-center">
                          <IndianRupee className="w-4 h-4 mr-1" />
                          Pay in Indian Rupees
                        </p>
                      </div>
                    </label>

                    <label className="flex items-center space-x-3 cursor-pointer p-4 border border-gray-300 rounded-lg hover:bg-gray-50">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="paypal"
                        checked={formData.paymentMethod === "paypal"}
                        onChange={(e) => updateFormData("paymentMethod", e.target.value)}
                        className="w-4 h-4 text-purple-600 focus:ring-purple-500"
                      />
                      <FaPaypal className="w-8 h-8 text-blue-500" />
                      <div>
                        <p className="font-semibold text-gray-800">PayPal</p>
                        <p className="text-sm text-gray-600 flex items-center">
                          <DollarSign className="w-4 h-4 mr-1" />
                          Pay in US Dollars
                        </p>
                      </div>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-lg border-0 sticky top-4">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-800">Order Summary</h2>
              </div>
              <div className="p-6 space-y-4">
                {formData.selectedService && (
                  <>
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-gray-800">
                          {getSelectedServiceData()?.name || formData.customServiceName || "Service"}
                        </p>
                        {formData.selectedService === "custom" && formData.customServiceDescription && (
                          <p className="text-sm text-gray-600 mt-1">{formData.customServiceDescription}</p>
                        )}
                      </div>
                    </div>

                    <div className="border-t border-gray-200 pt-4">
                      <div className="flex justify-between items-center">
                        <p className="font-semibold text-gray-800">Total Amount</p>
                        <div className="text-right">
                          {formData.paymentMethod && (
                            <>
                              <p className="text-2xl font-bold text-gray-800">
                                {getCurrentPrice().currency === "USD" ? "$" : "₹"}
                                {getCurrentPrice().amount.toLocaleString()}
                              </p>
                              <p className="text-sm text-gray-600">
                                {getCurrentPrice().currency === "USD" ? "US Dollars" : "Indian Rupees"}
                              </p>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="bg-purple-50 p-3 rounded-lg border border-purple-200">
                      <div className="flex items-center space-x-2">
                        <Globe className="w-4 h-4 text-purple-600" />
                        <p className="text-sm text-purple-600 font-medium">
                          {formData.paymentMethod === "paypal"
                            ? "International payment via PayPal"
                            : "Domestic payment via Razorpay"}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={handlePayment}
                      disabled={!isFormValid() || isLoading}
                      className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white py-3 px-4 rounded-md font-medium text-lg flex items-center justify-center"
                    >
                      {isLoading ? (
                        "Processing..."
                      ) : (
                        <>
                          <Zap className="w-5 h-5 mr-2" />
                          Pay {getCurrentPrice().currency === "USD" ? "$" : "₹"}
                          {getCurrentPrice().amount.toLocaleString()}
                        </>
                      )}
                    </button>

                    <div className="text-center">
                      <p className="text-xs text-gray-600">🔒 Your payment information is secure and encrypted</p>
                    </div>
                  </>
                )}

                {!formData.selectedService && (
                  <div className="text-center py-8">
                    <CreditCard className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">Select a service to see pricing</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Load Razorpay script */}
      <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
    </div>
  )
}
