"use client"

import { useState, useEffect } from "react"
import { CreditCard, DollarSign, IndianRupee, Globe, Zap, CheckCircle, AlertCircle, X } from "lucide-react"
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
  const [errors, setErrors] = useState({})
  const [notification, setNotification] = useState(null)
  const [razorpayLoaded, setRazorpayLoaded] = useState(false)

  useEffect(() => {
    const loadRazorpay = () => {
      return new Promise((resolve) => {
        const existingScript = document.getElementById("razorpay-script")
        if (existingScript) {
          setRazorpayLoaded(true)
          resolve(true)
          return
        }

        const script = document.createElement("script")
        script.id = "razorpay-script"
        script.src = "https://checkout.razorpay.com/v1/checkout.js"
        script.onload = () => {
          setRazorpayLoaded(true)
          resolve(true)
        }
        script.onerror = () => {
          console.error("Failed to load Razorpay script")
          setNotification({
            type: "error",
            message: "Payment system is currently unavailable. Please try again later.",
          })
          resolve(false)
        }
        document.body.appendChild(script)
      })
    }

    loadRazorpay()
  }, [])

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null)
      }, 5000)
      return () => clearTimeout(timer)
    }
  }, [notification])

  const updateFormData = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }))
    }
  }

  const validateForm = () => {
    const newErrors = {}

    if (!formData.name.trim()) newErrors.name = "Full name is required"
    if (!formData.email.trim()) {
      newErrors.email = "Email is required"
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address"
    }
    if (!formData.phone.trim()) {
      newErrors.phone = "Phone number is required"
    } else if (!/^\d{10,}$/.test(formData.phone.replace(/\D/g, ""))) {
      newErrors.phone = "Please enter a valid phone number"
    }
    if (!formData.selectedService) newErrors.selectedService = "Please select a service"
    if (!formData.paymentMethod) newErrors.paymentMethod = "Please select a payment method"

    if (formData.selectedService === "custom") {
      if (!formData.customServiceName.trim()) newErrors.customServiceName = "Service name is required"
      if (!formData.customAmount || Number.parseFloat(formData.customAmount) <= 0) {
        newErrors.customAmount = "Please enter a valid amount greater than 0"
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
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
    return validateForm()
  }

  const handlePayment = async () => {
    if (!validateForm()) {
      setNotification({
        type: "error",
        message: "Please fill in all required fields correctly.",
      })
      return
    }

    if (formData.paymentMethod === "razorpay" && !razorpayLoaded) {
      setNotification({
        type: "error",
        message: "Payment system is loading. Please wait a moment and try again.",
      })
      return
    }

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
      setNotification({
        type: "error",
        message: "Payment failed. Please check your connection and try again.",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleRazorpayPayment = async (priceData) => {
    if (!window.Razorpay) {
      throw new Error("Razorpay is not available")
    }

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

    if (!orderResponse.ok) {
      throw new Error("Failed to create payment order")
    }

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
        try {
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
            setNotification({
              type: "success",
              message: "Payment successful! Redirecting to receipt...",
            })
            setTimeout(() => {
              window.location.href = `/receipt?payment_id=${response.razorpay_payment_id}&type=service&amount=${priceData.amount}&currency=${priceData.currency}`
            }, 1500)
          } else {
            throw new Error("Payment verification failed")
          }
        } catch (error) {
          setNotification({
            type: "error",
            message: "Payment verification failed. Please contact support.",
          })
        }
      },
      prefill: {
        name: formData.name,
        email: formData.email,
        contact: formData.phone,
      },
      modal: {
        ondismiss: () => {
          setIsLoading(false)
          setNotification({
            type: "info",
            message: "Payment was cancelled. You can try again anytime.",
          })
        },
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

    if (!orderResponse.ok) {
      throw new Error("Failed to create PayPal order")
    }

    const { order } = await orderResponse.json()

    // Store form data for later use
    localStorage.setItem("paymentFormData", JSON.stringify(formData))
    localStorage.setItem("paymentDetails", JSON.stringify(priceData))

    setNotification({
      type: "info",
      message: "Redirecting to PayPal...",
    })

    // Redirect to PayPal for payment
    setTimeout(() => {
      window.location.href = order.links.find((link) => link.rel === "approve").href
    }, 1000)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-8 px-4">
      {notification && (
        <div
          className={`fixed top-4 right-4 z-50 max-w-md p-4 rounded-lg shadow-lg border-l-4 transform transition-all duration-300 ${
            notification.type === "success"
              ? "bg-green-50 border-green-500 text-green-800"
              : notification.type === "error"
                ? "bg-red-50 border-red-500 text-red-800"
                : "bg-blue-50 border-blue-500 text-blue-800"
          }`}
        >
          <div className="flex items-start">
            <div className="flex-shrink-0">
              {notification.type === "success" && <CheckCircle className="w-5 h-5 text-green-500" />}
              {notification.type === "error" && <AlertCircle className="w-5 h-5 text-red-500" />}
              {notification.type === "info" && <AlertCircle className="w-5 h-5 text-blue-500" />}
            </div>
            <div className="ml-3 flex-1">
              <p className="text-sm font-medium">{notification.message}</p>
            </div>
            <button
              onClick={() => setNotification(null)}
              className="ml-4 flex-shrink-0 text-gray-400 hover:text-gray-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
            <CreditCard className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-5xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent mb-4">
            Pay Online
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Secure and fast payment processing for all our professional services
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Form */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-xl border-0 overflow-hidden">
              <div className="bg-gradient-to-r from-purple-600 to-purple-700 p-6">
                <h2 className="text-2xl font-bold text-white flex items-center">
                  <CreditCard className="w-6 h-6 mr-3" />
                  Payment Details
                </h2>
              </div>
              <div className="p-8 space-y-8">
                {/* Personal Information */}
                <div className="space-y-6">
                  <h3 className="text-xl font-bold text-gray-800 flex items-center">
                    <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center mr-3">
                      <span className="text-purple-600 font-bold text-sm">1</span>
                    </div>
                    Personal Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label htmlFor="name" className="block text-sm font-semibold text-gray-800 mb-2">
                        Full Name *
                      </label>
                      <input
                        id="name"
                        type="text"
                        value={formData.name}
                        onChange={(e) => updateFormData("name", e.target.value)}
                        className={`w-full px-4 py-3 bg-gray-50 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 ${
                          errors.name ? "border-red-300 bg-red-50" : "border-gray-200 hover:border-gray-300"
                        }`}
                        placeholder="Enter your full name"
                      />
                      {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
                    </div>
                    <div>
                      <label htmlFor="email" className="block text-sm font-semibold text-gray-800 mb-2">
                        Email Address *
                      </label>
                      <input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => updateFormData("email", e.target.value)}
                        className={`w-full px-4 py-3 bg-gray-50 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 ${
                          errors.email ? "border-red-300 bg-red-50" : "border-gray-200 hover:border-gray-300"
                        }`}
                        placeholder="Enter your email"
                      />
                      {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="phone" className="block text-sm font-semibold text-gray-800 mb-2">
                      Phone Number *
                    </label>
                    <input
                      id="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => updateFormData("phone", e.target.value)}
                      className={`w-full px-4 py-3 bg-gray-50 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 ${
                        errors.phone ? "border-red-300 bg-red-50" : "border-gray-200 hover:border-gray-300"
                      }`}
                      placeholder="Enter your phone number"
                    />
                    {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone}</p>}
                  </div>
                </div>

                {/* Service Selection */}
                <div className="space-y-6">
                  <h3 className="text-xl font-bold text-gray-800 flex items-center">
                    <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center mr-3">
                      <span className="text-purple-600 font-bold text-sm">2</span>
                    </div>
                    Select Service
                  </h3>
                  <select
                    value={formData.selectedService}
                    onChange={(e) => updateFormData("selectedService", e.target.value)}
                    className={`w-full px-4 py-3 bg-gray-50 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 ${
                      errors.selectedService ? "border-red-300 bg-red-50" : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <option value="">Choose a service</option>
                    {predefinedServices.map((service) => (
                      <option key={service.id} value={service.id}>
                        {service.name}{" "}
                        {service.id !== "custom" && `- ₹${service.priceINR.toLocaleString()} / $${service.priceUSD}`}
                      </option>
                    ))}
                  </select>
                  {errors.selectedService && <p className="text-red-500 text-xs mt-1">{errors.selectedService}</p>}

                  {/* Custom Service Fields */}
                  {formData.selectedService === "custom" && (
                    <div className="bg-purple-50 p-6 rounded-xl border border-purple-200 space-y-4">
                      <div>
                        <label htmlFor="customServiceName" className="block text-sm font-semibold text-gray-800 mb-2">
                          Custom Service Name *
                        </label>
                        <input
                          id="customServiceName"
                          type="text"
                          value={formData.customServiceName}
                          onChange={(e) => updateFormData("customServiceName", e.target.value)}
                          className={`w-full px-4 py-3 bg-white border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 ${
                            errors.customServiceName
                              ? "border-red-300 bg-red-50"
                              : "border-gray-200 hover:border-gray-300"
                          }`}
                          placeholder="Enter service name"
                        />
                        {errors.customServiceName && (
                          <p className="text-red-500 text-xs mt-1">{errors.customServiceName}</p>
                        )}
                      </div>
                      <div>
                        <label
                          htmlFor="customServiceDescription"
                          className="block text-sm font-semibold text-gray-800 mb-2"
                        >
                          Service Description
                        </label>
                        <textarea
                          id="customServiceDescription"
                          value={formData.customServiceDescription}
                          onChange={(e) => updateFormData("customServiceDescription", e.target.value)}
                          className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent hover:border-gray-300 transition-all duration-200"
                          placeholder="Describe your custom service requirements"
                          rows={3}
                        />
                      </div>
                      <div>
                        <label htmlFor="customAmount" className="block text-sm font-semibold text-gray-800 mb-2">
                          Amount *
                        </label>
                        <input
                          id="customAmount"
                          type="number"
                          value={formData.customAmount}
                          onChange={(e) => updateFormData("customAmount", e.target.value)}
                          className={`w-full px-4 py-3 bg-white border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 ${
                            errors.customAmount ? "border-red-300 bg-red-50" : "border-gray-200 hover:border-gray-300"
                          }`}
                          placeholder="Enter amount"
                          min="1"
                        />
                        {errors.customAmount && <p className="text-red-500 text-xs mt-1">{errors.customAmount}</p>}
                      </div>
                    </div>
                  )}
                </div>

                {/* Payment Method */}
                <div className="space-y-6">
                  <h3 className="text-xl font-bold text-gray-800 flex items-center">
                    <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center mr-3">
                      <span className="text-purple-600 font-bold text-sm">3</span>
                    </div>
                    Payment Method
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label
                      className={`flex items-center space-x-4 cursor-pointer p-6 border-2 rounded-xl transition-all duration-200 ${
                        formData.paymentMethod === "razorpay"
                          ? "border-purple-500 bg-purple-50 shadow-md"
                          : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="razorpay"
                        checked={formData.paymentMethod === "razorpay"}
                        onChange={(e) => updateFormData("paymentMethod", e.target.value)}
                        className="w-5 h-5 text-purple-600 focus:ring-purple-500"
                      />
                      <SiRazorpay className="w-10 h-10 text-blue-600" />
                      <div>
                        <p className="font-bold text-gray-800">Razorpay</p>
                        <p className="text-sm text-gray-600 flex items-center">
                          <IndianRupee className="w-4 h-4 mr-1" />
                          Pay in Indian Rupees
                        </p>
                      </div>
                    </label>

                    <label
                      className={`flex items-center space-x-4 cursor-pointer p-6 border-2 rounded-xl transition-all duration-200 ${
                        formData.paymentMethod === "paypal"
                          ? "border-purple-500 bg-purple-50 shadow-md"
                          : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="paypal"
                        checked={formData.paymentMethod === "paypal"}
                        onChange={(e) => updateFormData("paymentMethod", e.target.value)}
                        className="w-5 h-5 text-purple-600 focus:ring-purple-500"
                      />
                      <FaPaypal className="w-10 h-10 text-blue-500" />
                      <div>
                        <p className="font-bold text-gray-800">PayPal</p>
                        <p className="text-sm text-gray-600 flex items-center">
                          <DollarSign className="w-4 h-4 mr-1" />
                          Pay in US Dollars
                        </p>
                      </div>
                    </label>
                  </div>
                  {errors.paymentMethod && <p className="text-red-500 text-xs mt-1">{errors.paymentMethod}</p>}
                </div>
              </div>
            </div>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-xl border-0 sticky top-4 overflow-hidden">
              <div className="bg-gradient-to-r from-gray-800 to-gray-700 p-6">
                <h2 className="text-2xl font-bold text-white">Order Summary</h2>
              </div>
              <div className="p-6 space-y-6">
                {formData.selectedService && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-bold text-gray-800 text-lg">
                          {getSelectedServiceData()?.name || formData.customServiceName || "Service"}
                        </p>
                        {formData.selectedService === "custom" && formData.customServiceDescription && (
                          <p className="text-sm text-gray-600 mt-2 p-3 bg-gray-50 rounded-lg">
                            {formData.customServiceDescription}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="border-t-2 border-gray-200 pt-4">
                      <div className="flex justify-between items-center">
                        <p className="font-bold text-gray-800 text-lg">Total Amount</p>
                        <div className="text-right">
                          {formData.paymentMethod && (
                            <>
                              <p className="text-3xl font-bold text-gray-800">
                                {getCurrentPrice().currency === "USD" ? "$" : "₹"}
                                {getCurrentPrice().amount.toLocaleString()}
                              </p>
                              <p className="text-sm text-gray-600 font-medium">
                                {getCurrentPrice().currency === "USD" ? "US Dollars" : "Indian Rupees"}
                              </p>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="bg-gradient-to-r from-purple-50 to-purple-100 p-4 rounded-xl border border-purple-200">
                      <div className="flex items-center space-x-3">
                        <Globe className="w-5 h-5 text-purple-600" />
                        <p className="text-sm text-purple-700 font-semibold">
                          {formData.paymentMethod === "paypal"
                            ? "International payment via PayPal"
                            : "Domestic payment via Razorpay"}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={handlePayment}
                      disabled={!isFormValid() || isLoading}
                      className="w-full bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed text-white py-4 px-6 rounded-xl font-bold text-lg flex items-center justify-center transition-all duration-200 transform hover:scale-105 disabled:hover:scale-100 shadow-lg"
                    >
                      {isLoading ? (
                        <div className="flex items-center">
                          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                          Processing...
                        </div>
                      ) : (
                        <>
                          <Zap className="w-6 h-6 mr-3" />
                          Pay {getCurrentPrice().currency === "USD" ? "$" : "₹"}
                          {getCurrentPrice().amount.toLocaleString()}
                        </>
                      )}
                    </button>

                    <div className="text-center bg-green-50 p-3 rounded-lg border border-green-200">
                      <p className="text-sm text-green-700 font-medium flex items-center justify-center">
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Your payment information is secure and encrypted
                      </p>
                    </div>
                  </div>
                )}

                {!formData.selectedService && (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <CreditCard className="w-8 h-8 text-gray-400" />
                    </div>
                    <p className="text-gray-600 font-medium">Select a service to see pricing</p>
                    <p className="text-sm text-gray-500 mt-2">Choose from our professional services above</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
