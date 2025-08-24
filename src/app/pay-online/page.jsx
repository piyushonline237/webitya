"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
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
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <CreditCard className="w-8 h-8 text-accent" />
          </div>
          <h1 className="text-4xl font-bold text-foreground mb-4">Pay Online</h1>
          <p className="text-lg text-muted-foreground">Secure payment for our services</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Form */}
          <div className="lg:col-span-2">
            <Card className="shadow-lg border-0 bg-card">
              <CardHeader>
                <CardTitle className="text-xl text-foreground">Payment Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Personal Information */}
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-4">Personal Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="name" className="text-sm font-medium text-foreground">
                        Full Name *
                      </Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => updateFormData("name", e.target.value)}
                        className="mt-2 bg-input border-border focus:ring-ring"
                        placeholder="Enter your full name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="email" className="text-sm font-medium text-foreground">
                        Email Address *
                      </Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => updateFormData("email", e.target.value)}
                        className="mt-2 bg-input border-border focus:ring-ring"
                        placeholder="Enter your email"
                      />
                    </div>
                  </div>
                  <div className="mt-4">
                    <Label htmlFor="phone" className="text-sm font-medium text-foreground">
                      Phone Number *
                    </Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => updateFormData("phone", e.target.value)}
                      className="mt-2 bg-input border-border focus:ring-ring"
                      placeholder="Enter your phone number"
                    />
                  </div>
                </div>

                {/* Service Selection */}
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-4">Select Service</h3>
                  <Select
                    value={formData.selectedService}
                    onValueChange={(value) => updateFormData("selectedService", value)}
                  >
                    <SelectTrigger className="bg-input border-border focus:ring-ring">
                      <SelectValue placeholder="Choose a service" />
                    </SelectTrigger>
                    <SelectContent>
                      {predefinedServices.map((service) => (
                        <SelectItem key={service.id} value={service.id}>
                          <div className="flex justify-between items-center w-full">
                            <span>{service.name}</span>
                            {service.id !== "custom" && (
                              <span className="ml-4 text-muted-foreground">
                                ₹{service.priceINR.toLocaleString()} / ${service.priceUSD}
                              </span>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {/* Custom Service Fields */}
                  {formData.selectedService === "custom" && (
                    <div className="mt-4 space-y-4">
                      <div>
                        <Label htmlFor="customServiceName" className="text-sm font-medium text-foreground">
                          Custom Service Name *
                        </Label>
                        <Input
                          id="customServiceName"
                          value={formData.customServiceName}
                          onChange={(e) => updateFormData("customServiceName", e.target.value)}
                          className="mt-2 bg-input border-border focus:ring-ring"
                          placeholder="Enter service name"
                        />
                      </div>
                      <div>
                        <Label htmlFor="customServiceDescription" className="text-sm font-medium text-foreground">
                          Service Description
                        </Label>
                        <Textarea
                          id="customServiceDescription"
                          value={formData.customServiceDescription}
                          onChange={(e) => updateFormData("customServiceDescription", e.target.value)}
                          className="mt-2 bg-input border-border focus:ring-ring"
                          placeholder="Describe your custom service requirements"
                          rows={3}
                        />
                      </div>
                      <div>
                        <Label htmlFor="customAmount" className="text-sm font-medium text-foreground">
                          Amount *
                        </Label>
                        <Input
                          id="customAmount"
                          type="number"
                          value={formData.customAmount}
                          onChange={(e) => updateFormData("customAmount", e.target.value)}
                          className="mt-2 bg-input border-border focus:ring-ring"
                          placeholder="Enter amount"
                          min="1"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Payment Method */}
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-4">Payment Method</h3>
                  <RadioGroup
                    value={formData.paymentMethod}
                    onValueChange={(value) => updateFormData("paymentMethod", value)}
                    className="grid grid-cols-1 md:grid-cols-2 gap-4"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="razorpay" id="razorpay" />
                      <Label
                        htmlFor="razorpay"
                        className="flex items-center space-x-3 cursor-pointer p-4 border border-border rounded-lg hover:bg-muted flex-1"
                      >
                        <SiRazorpay className="w-8 h-8 text-blue-600" />
                        <div>
                          <p className="font-semibold text-foreground">Razorpay</p>
                          <p className="text-sm text-muted-foreground flex items-center">
                            <IndianRupee className="w-4 h-4 mr-1" />
                            Pay in Indian Rupees
                          </p>
                        </div>
                      </Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="paypal" id="paypal" />
                      <Label
                        htmlFor="paypal"
                        className="flex items-center space-x-3 cursor-pointer p-4 border border-border rounded-lg hover:bg-muted flex-1"
                      >
                        <FaPaypal className="w-8 h-8 text-blue-500" />
                        <div>
                          <p className="font-semibold text-foreground">PayPal</p>
                          <p className="text-sm text-muted-foreground flex items-center">
                            <DollarSign className="w-4 h-4 mr-1" />
                            Pay in US Dollars
                          </p>
                        </div>
                      </Label>
                    </div>
                  </RadioGroup>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <Card className="shadow-lg border-0 bg-card sticky top-4">
              <CardHeader>
                <CardTitle className="text-xl text-foreground">Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {formData.selectedService && (
                  <>
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-foreground">
                          {getSelectedServiceData()?.name || formData.customServiceName || "Service"}
                        </p>
                        {formData.selectedService === "custom" && formData.customServiceDescription && (
                          <p className="text-sm text-muted-foreground mt-1">{formData.customServiceDescription}</p>
                        )}
                      </div>
                    </div>

                    <div className="border-t border-border pt-4">
                      <div className="flex justify-between items-center">
                        <p className="font-semibold text-foreground">Total Amount</p>
                        <div className="text-right">
                          {formData.paymentMethod && (
                            <>
                              <p className="text-2xl font-bold text-foreground">
                                {getCurrentPrice().currency === "USD" ? "$" : "₹"}
                                {getCurrentPrice().amount.toLocaleString()}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                {getCurrentPrice().currency === "USD" ? "US Dollars" : "Indian Rupees"}
                              </p>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="bg-accent/10 p-3 rounded-lg">
                      <div className="flex items-center space-x-2">
                        <Globe className="w-4 h-4 text-accent" />
                        <p className="text-sm text-accent font-medium">
                          {formData.paymentMethod === "paypal"
                            ? "International payment via PayPal"
                            : "Domestic payment via Razorpay"}
                        </p>
                      </div>
                    </div>

                    <Button
                      onClick={handlePayment}
                      disabled={!isFormValid() || isLoading}
                      className="w-full bg-accent hover:bg-accent/90 text-accent-foreground py-3 text-lg"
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
                    </Button>

                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">
                        🔒 Your payment information is secure and encrypted
                      </p>
                    </div>
                  </>
                )}

                {!formData.selectedService && (
                  <div className="text-center py-8">
                    <CreditCard className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">Select a service to see pricing</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Load Razorpay script */}
      <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
    </div>
  )
}
