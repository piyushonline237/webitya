"use client"

import { useState, useEffect, useMemo } from "react"
import { CreditCard, DollarSign, IndianRupee, CheckCircle, X, AlertTriangle } from "lucide-react"
import { FaPaypal } from "react-icons/fa"
import { SiRazorpay } from "react-icons/si"
import { getRazorpayKey } from "../actions/razorpay-actions"

const predefinedServices = [
  { id: "web-development", name: "Web Development", priceINR: 25000, priceUSD: 300 },
  { id: "mobile-app", name: "Mobile App Development", priceINR: 50000, priceUSD: 600 },
  { id: "ui-ux-design", name: "UI/UX Design", priceINR: 15000, priceUSD: 180 },
  { id: "digital-marketing", name: "Digital Marketing", priceINR: 20000, priceUSD: 240 },
  { id: "seo-services", name: "SEO Services", priceINR: 12000, priceUSD: 145 },
  { id: "consultation", name: "Business Consultation", priceINR: 5000, priceUSD: 60 },
  { id: "custom", name: "Custom Service", priceINR: 1, priceUSD: 0 },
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
  const [errors, setErrors] = useState({})
  const [notification, setNotification] = useState("")
  const [errorModal, setErrorModal] = useState("")
  const [razorpayLoaded, setRazorpayLoaded] = useState(false)
  const [razorpayKey, setRazorpayKey] = useState(null)

  const selectedService = useMemo(() => {
    return predefinedServices.find((service) => service.id === formData.selectedService) || null
  }, [formData.selectedService])

  const currentPrice = useMemo(() => {
    if (!formData.selectedService) return { amount: 0, currency: "INR" }

    if (formData.selectedService === "custom") {
      const amount = Number.parseFloat(formData.customAmount) || 0
      return {
        amount: amount,
        currency: formData.paymentMethod === "paypal" ? "USD" : "INR",
      }
    }

    const service = predefinedServices.find((s) => s.id === formData.selectedService)
    if (!service) return { amount: 0, currency: "INR" }

    return {
      amount: formData.paymentMethod === "paypal" ? service.priceUSD : service.priceINR,
      currency: formData.paymentMethod === "paypal" ? "USD" : "INR",
    }
  }, [formData.selectedService, formData.customAmount, formData.paymentMethod])

  const isFormValid = useMemo(() => {
    if (!formData.name.trim()) return false
    if (!formData.email.trim() || !/\S+@\S+\.\S+/.test(formData.email)) return false
    if (!formData.phone.trim() || !/^\d{10,}$/.test(formData.phone.replace(/\D/g, ""))) return false
    if (!formData.selectedService) return false
    if (!formData.paymentMethod) return false

    if (formData.selectedService === "custom") {
      if (!formData.customServiceName.trim()) return false
      if (!formData.customAmount || Number.parseFloat(formData.customAmount) <= 0) return false
    }

    return true
  }, [formData])

  useEffect(() => {
    const loadRazorpayKey = async () => {
      try {
        const key = await getRazorpayKey()
        setRazorpayKey(key)
      } catch (error) {
        console.error("Failed to load Razorpay key:", error)
        setNotification("Payment system not configured")
      }
    }

    loadRazorpayKey()

    const script = document.createElement("script")
    script.src = "https://checkout.razorpay.com/v1/checkout.js"
    script.onload = () => setRazorpayLoaded(true)
    script.onerror = () => setNotification("Payment system unavailable")
    document.body.appendChild(script)

    return () => {
      const existingScript = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]')
      if (existingScript) {
        document.body.removeChild(existingScript)
      }
    }
  }, [])

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(""), 4000)
      return () => clearTimeout(timer)
    }
  }, [notification])

  useEffect(() => {
    if (errorModal) {
      const timer = setTimeout(() => setErrorModal(""), 8000)
      return () => clearTimeout(timer)
    }
  }, [errorModal])

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }))
    }
  }

  const validateForm = () => {
    const newErrors = {}

    if (!formData.name.trim()) newErrors.name = "Name required"
    if (!formData.email.trim() || !/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = "Valid email required"
    if (!formData.phone.trim() || !/^\d{10,}$/.test(formData.phone.replace(/\D/g, "")))
      newErrors.phone = "Valid phone required"
    if (!formData.selectedService) newErrors.selectedService = "Service required"
    if (!formData.paymentMethod) newErrors.paymentMethod = "Payment method required"

    if (formData.selectedService === "custom") {
      if (!formData.customServiceName.trim()) newErrors.customServiceName = "Service name required"
      if (!formData.customAmount || Number.parseFloat(formData.customAmount) <= 0)
        newErrors.customAmount = "Valid amount required"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handlePayment = async () => {
    if (!validateForm()) {
      setNotification("Please fill all required fields")
      return
    }

    if (formData.paymentMethod === "razorpay" && (!razorpayLoaded || !razorpayKey)) {
      setNotification("Payment system loading, please wait")
      return
    }

    setIsLoading(true)

    try {
      if (formData.paymentMethod === "razorpay") {
        await handleRazorpayPayment()
      } else {
        await handlePayPalPayment()
      }
    } catch (error) {
      console.error("Payment error:", error)
      setNotification("Payment failed. Please try again")
      setIsLoading(false)
    }
  }

  const handleRazorpayPayment = async () => {
    if (!razorpayKey) {
      setNotification("Payment system not configured. Please contact support.")
      setIsLoading(false)
      return
    }

    const orderResponse = await fetch("/api/create-razorpay-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: currentPrice.amount,
        currency: currentPrice.currency,
        receipt: `payment_${Date.now()}`,
      }),
    })

    const { order } = await orderResponse.json()

    const options = {
      key: razorpayKey,
      amount: order.amount,
      currency: order.currency,
      name: "Webitya",
      description: selectedService?.name || formData.customServiceName,
      order_id: order.id,
      handler: async (response) => {
        try {
          console.log("[v0] Payment response received:", response)

          const verifyResponse = await fetch("/api/verify-razorpay-payment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              userDetails: formData,
              paymentDetails: {
                amount: currentPrice.amount,
                currency: currentPrice.currency,
                service: selectedService?.name || formData.customServiceName,
                customService: formData.selectedService === "custom" ? formData.customServiceDescription : null,
              },
            }),
          })

          console.log("[v0] Verification response status:", verifyResponse.status)

          if (!verifyResponse.ok) {
            const errorText = await verifyResponse.text()
            console.error("[v0] Verification response error:", errorText)
            throw new Error(`Verification failed with status: ${verifyResponse.status}`)
          }

          const result = await verifyResponse.json()
          console.log("[v0] Verification result:", result)

          if (result.success && result.verified) {
            setNotification("Payment successful! Redirecting to receipt...")
            setIsLoading(false)

            const receiptData = {
              payment_id: response.razorpay_payment_id,
              order_id: response.razorpay_order_id,
              type: "service",
              amount: currentPrice.amount,
              currency: currentPrice.currency,
              service: selectedService?.name || formData.customServiceName,
              customerName: formData.name,
              customerEmail: formData.email,
              customerPhone: formData.phone,
              paymentMethod: "Razorpay",
              timestamp: new Date().toISOString(),
            }

            localStorage.setItem("receiptData", JSON.stringify(receiptData))

            setTimeout(() => {
              window.location.href = `/receipt?payment_id=${response.razorpay_payment_id}&type=service&amount=${currentPrice.amount}&currency=${currentPrice.currency}`
            }, 2000)
          } else {
            throw new Error(result.error || "Payment verification failed")
          }
        } catch (error) {
          console.error("[v0] Payment verification error:", error)
          setNotification("Payment verification failed. Please contact support.")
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
          console.log("[v0] Payment modal dismissed")
          setIsLoading(false)
          setNotification("Payment cancelled")
        },
      },
    }

    const rzp = new window.Razorpay(options)
    rzp.open()
  }

  const handlePayPalPayment = async () => {
    try {
      console.log("[v0] Starting PayPal payment with:", {
        amount: currentPrice.amount,
        currency: currentPrice.currency,
      })

      const orderResponse = await fetch("/api/create-paypal-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: currentPrice.amount,
          currency: currentPrice.currency,
        }),
      })

      console.log("[v0] PayPal order response status:", orderResponse.status)

      if (!orderResponse.ok) {
        const errorText = await orderResponse.text()
        console.error("[v0] PayPal order creation failed:", errorText)
        throw new Error(`PayPal order creation failed: ${orderResponse.status}`)
      }

      const orderData = await orderResponse.json()
      console.log("[v0] PayPal order data:", orderData)

      if (!orderData.success || !orderData.order) {
        throw new Error(orderData.error || "Failed to create PayPal order")
      }

      const { order } = orderData

      if (order.error || order.error_description) {
        console.error("[v0] PayPal order contains error:", order)
        throw new Error(`PayPal Error: ${order.error_description || order.error || "Unknown PayPal error"}`)
      }

      const receiptData = {
        payment_id: order.id,
        order_id: order.id,
        type: "service",
        amount: currentPrice.amount,
        currency: currentPrice.currency,
        service: selectedService?.name || formData.customServiceName,
        customerName: formData.name,
        customerEmail: formData.email,
        customerPhone: formData.phone,
        paymentMethod: "PayPal",
        timestamp: new Date().toISOString(),
      }

      localStorage.setItem("receiptData", JSON.stringify(receiptData))
      localStorage.setItem("paymentFormData", JSON.stringify(formData))
      localStorage.setItem("paymentDetails", JSON.stringify(currentPrice))

      const approvalUrl = order.links?.find((link) => link.rel === "approve")?.href

      if (!approvalUrl) {
        console.error("[v0] No approval URL found in order:", order)
        throw new Error("PayPal approval URL not found")
      }

      console.log("[v0] Redirecting to PayPal:", approvalUrl)
      setNotification("Redirecting to PayPal...")

      setTimeout(() => {
        window.location.href = approvalUrl
      }, 1000)
    } catch (error) {
      console.error("[v0] PayPal payment error:", error)
      setErrorModal(`PayPal payment failed: ${error.message}`)
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-6 px-4">
      {notification && (
        <div className="fixed top-4 right-4 z-50 bg-white border border-gray-200 rounded-lg shadow-lg p-4 max-w-sm">
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-5 h-5 text-green-500" />
            <p className="text-sm text-gray-800">{notification}</p>
          </div>
        </div>
      )}

      {errorModal && (
        <div className="fixed bottom-4 right-4 z-50 bg-red-50 border border-red-200 rounded-lg shadow-lg p-4 max-w-sm">
          <div className="flex items-start space-x-2">
            <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm text-red-800 font-medium">Payment Error</p>
              <p className="text-xs text-red-700 mt-1">{errorModal}</p>
            </div>
            <button onClick={() => setErrorModal("")} className="text-red-400 hover:text-red-600 flex-shrink-0">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Pay Online</h1>
          <p className="text-gray-600">Secure payment for our services</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow border p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-6">Payment Details</h2>

              <div className="mb-6">
                <h3 className="text-lg font-medium text-gray-800 mb-4">Personal Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => handleInputChange("name", e.target.value)}
                      className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        errors.name ? "border-red-300" : "border-gray-300"
                      }`}
                      placeholder="Enter your name"
                    />
                    {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleInputChange("email", e.target.value)}
                      className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        errors.email ? "border-red-300" : "border-gray-300"
                      }`}
                      placeholder="Enter your email"
                    />
                    {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone *</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => handleInputChange("phone", e.target.value)}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      errors.phone ? "border-red-300" : "border-gray-300"
                    }`}
                    placeholder="Enter your phone"
                  />
                  {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone}</p>}
                </div>
              </div>

              <div className="mb-6">
                <h3 className="text-lg font-medium text-gray-800 mb-4">Select Service</h3>
                <select
                  value={formData.selectedService}
                  onChange={(e) => handleInputChange("selectedService", e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.selectedService ? "border-red-300" : "border-gray-300"
                  }`}
                >
                  <option value="">Choose a service</option>
                  {predefinedServices.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name}
                      {service.id !== "custom" && ` - ₹${service.priceINR.toLocaleString()} / $${service.priceUSD}`}
                    </option>
                  ))}
                </select>
                {errors.selectedService && <p className="text-red-500 text-xs mt-1">{errors.selectedService}</p>}

                {formData.selectedService === "custom" && (
                  <div className="mt-4 p-4 bg-gray-50 rounded-md space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Service Name *</label>
                      <input
                        type="text"
                        value={formData.customServiceName}
                        onChange={(e) => handleInputChange("customServiceName", e.target.value)}
                        className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                          errors.customServiceName ? "border-red-300" : "border-gray-300"
                        }`}
                        placeholder="Enter service name"
                      />
                      {errors.customServiceName && (
                        <p className="text-red-500 text-xs mt-1">{errors.customServiceName}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                      <textarea
                        value={formData.customServiceDescription}
                        onChange={(e) => handleInputChange("customServiceDescription", e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Describe your service"
                        rows={3}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Amount *</label>
                      <input
                        type="number"
                        value={formData.customAmount}
                        onChange={(e) => handleInputChange("customAmount", e.target.value)}
                        className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                          errors.customAmount ? "border-red-300" : "border-gray-300"
                        }`}
                        placeholder="Enter amount"
                        min="1"
                      />
                      {errors.customAmount && <p className="text-red-500 text-xs mt-1">{errors.customAmount}</p>}
                    </div>
                  </div>
                )}
              </div>

              <div className="mb-6">
                <h3 className="text-lg font-medium text-gray-800 mb-4">Payment Method</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label
                    className={`flex items-center p-4 border rounded-md cursor-pointer ${
                      formData.paymentMethod === "razorpay" ? "border-blue-500 bg-blue-50" : "border-gray-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="razorpay"
                      checked={formData.paymentMethod === "razorpay"}
                      onChange={(e) => handleInputChange("paymentMethod", e.target.value)}
                      className="mr-3"
                    />
                    <SiRazorpay className="w-8 h-8 text-blue-600 mr-3" />
                    <div>
                      <p className="font-medium">Razorpay</p>
                      <p className="text-sm text-gray-600 flex items-center">
                        <IndianRupee className="w-4 h-4 mr-1" />
                        Indian Rupees
                      </p>
                    </div>
                  </label>

                  <label
                    className={`flex items-center p-4 border rounded-md cursor-pointer ${
                      formData.paymentMethod === "paypal" ? "border-blue-500 bg-blue-50" : "border-gray-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="paypal"
                      checked={formData.paymentMethod === "paypal"}
                      onChange={(e) => handleInputChange("paymentMethod", e.target.value)}
                      className="mr-3"
                    />
                    <FaPaypal className="w-8 h-8 text-blue-500 mr-3" />
                    <div>
                      <p className="font-medium">PayPal</p>
                      <p className="text-sm text-gray-600 flex items-center">
                        <DollarSign className="w-4 h-4 mr-1" />
                        US Dollars
                      </p>
                    </div>
                  </label>
                </div>
                {errors.paymentMethod && <p className="text-red-500 text-xs mt-1">{errors.paymentMethod}</p>}
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow border p-6 sticky top-4">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Order Summary</h2>

              {formData.selectedService ? (
                <div className="space-y-4">
                  <div>
                    <p className="font-medium text-gray-800">
                      {formData.selectedService === "custom"
                        ? formData.customServiceName || "Custom Service"
                        : predefinedServices.find((s) => s.id === formData.selectedService)?.name || "Selected Service"}
                    </p>
                    {formData.selectedService === "custom" && formData.customServiceDescription && (
                      <p className="text-sm text-gray-600 mt-1 p-2 bg-gray-50 rounded">
                        {formData.customServiceDescription}
                      </p>
                    )}
                  </div>

                  <div className="border-t pt-4">
                    <div className="flex justify-between items-center">
                      <p className="font-semibold text-gray-800">Total</p>
                      {formData.paymentMethod && (
                        <p className="text-2xl font-bold text-gray-800">
                          {currentPrice.currency === "USD" ? "$" : "₹"}
                          {currentPrice.amount.toLocaleString()}
                        </p>
                      )}
                    </div>
                    {formData.paymentMethod && (
                      <p className="text-sm text-gray-600 text-right">
                        {currentPrice.currency === "USD" ? "US Dollars" : "Indian Rupees"}
                      </p>
                    )}
                  </div>

                  <button
                    onClick={handlePayment}
                    disabled={!isFormValid || isLoading}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white py-3 px-4 rounded-md font-medium transition-colors"
                  >
                    {isLoading ? (
                      <div className="flex items-center justify-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Processing...
                      </div>
                    ) : (
                      `Pay ${currentPrice.currency === "USD" ? "$" : "₹"}${currentPrice.amount.toLocaleString()}`
                    )}
                  </button>

                  <div className="text-center">
                    <p className="text-xs text-gray-500 flex items-center justify-center">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Secure payment processing
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <CreditCard className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                  <p className="text-gray-600">Select a service to see pricing</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
