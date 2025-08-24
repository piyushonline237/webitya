"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Calendar } from "@/components/ui/calendar"
import { CheckCircle, User, CalendarIcon, CreditCard, ArrowLeft, ArrowRight } from "lucide-react"
import { FaPaypal } from "react-icons/fa"
import { SiRazorpay } from "react-icons/si"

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
    // Create Razorpay order
    const orderResponse = await fetch("/api/create-razorpay-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: 5000, // ₹50 in paise
        currency: "INR",
        receipt: `meeting_${Date.now()}`,
      }),
    })

    const { order } = await orderResponse.json()

    // Initialize Razorpay
    const options = {
      key: "rzp_live_R6NNxjOWTpFlM1",
      amount: order.amount,
      currency: order.currency,
      name: "Webitya",
      description: "Meeting Schedule Payment",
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
              amount: 50,
              currency: "INR",
              service: "Meeting Schedule",
              meetingDate: `${formData.selectedDate?.toDateString()} at ${formData.selectedTime}`,
            },
          }),
        })

        const result = await verifyResponse.json()
        if (result.success) {
          window.location.href = `/receipt?payment_id=${response.razorpay_payment_id}&type=meeting`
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

  const handlePayPalPayment = async () => {
    // Create PayPal order
    const orderResponse = await fetch("/api/create-paypal-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: 10, // $10 USD
        currency: "USD",
      }),
    })

    const { order } = await orderResponse.json()

    // Redirect to PayPal for payment
    window.location.href = order.links.find((link) => link.rel === "approve").href
  }

  const ProgressIndicator = () => (
    <div className="flex items-center justify-center mb-8">
      {[1, 2, 3].map((step) => (
        <div key={step} className="flex items-center">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium ${
              currentStep >= step ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            }`}
          >
            {currentStep > step ? <CheckCircle className="w-5 h-5" /> : step}
          </div>
          {step < 3 && <div className={`w-16 h-1 mx-2 ${currentStep > step ? "bg-primary" : "bg-muted"}`} />}
        </div>
      ))}
    </div>
  )

  const StepHeader = ({ icon: Icon, title, description }) => (
    <div className="text-center mb-8">
      <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-4">
        <Icon className="w-8 h-8 text-accent" />
      </div>
      <h2 className="text-2xl font-bold text-foreground mb-2">{title}</h2>
      <p className="text-muted-foreground">{description}</p>
    </div>
  )

  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-foreground mb-4">Schedule a Meeting</h1>
          <p className="text-lg text-muted-foreground">Book your consultation with our experts</p>
        </div>

        <ProgressIndicator />

        <Card className="shadow-lg border-0 bg-card">
          <CardContent className="p-8">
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
                      <Label htmlFor="company" className="text-sm font-medium text-foreground">
                        Company Name *
                      </Label>
                      <Input
                        id="company"
                        value={formData.company}
                        onChange={(e) => updateFormData("company", e.target.value)}
                        className="mt-2 bg-input border-border focus:ring-ring"
                        placeholder="Enter your company name"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="email" className="text-sm font-medium text-foreground">
                      Business Email *
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => updateFormData("email", e.target.value)}
                      className="mt-2 bg-input border-border focus:ring-ring"
                      placeholder="Enter your business email"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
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
                    <div>
                      <Label htmlFor="country" className="text-sm font-medium text-foreground">
                        Country *
                      </Label>
                      <Select value={formData.country} onValueChange={(value) => updateFormData("country", value)}>
                        <SelectTrigger className="mt-2 bg-input border-border focus:ring-ring">
                          <SelectValue placeholder="Select your country" />
                        </SelectTrigger>
                        <SelectContent>
                          {countries.map((country) => (
                            <SelectItem key={country} value={country}>
                              {country}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end mt-8">
                  <Button
                    onClick={() => setCurrentStep(2)}
                    disabled={!isStep1Valid()}
                    className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-3"
                  >
                    Next Step <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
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
                    <Label className="text-sm font-medium text-foreground mb-4 block">Select Date *</Label>
                    <div className="flex justify-center">
                      <Calendar
                        mode="single"
                        selected={formData.selectedDate}
                        onSelect={(date) => updateFormData("selectedDate", date)}
                        disabled={(date) => date < getMinDate()}
                        className="rounded-md border border-border"
                      />
                    </div>
                  </div>

                  {formData.selectedDate && (
                    <div>
                      <Label className="text-sm font-medium text-foreground mb-4 block">Select Time *</Label>
                      <div className="grid grid-cols-3 gap-3">
                        {timeSlots.map((time) => (
                          <Button
                            key={time}
                            variant={formData.selectedTime === time ? "default" : "outline"}
                            onClick={() => updateFormData("selectedTime", time)}
                            className={`p-3 ${
                              formData.selectedTime === time
                                ? "bg-accent hover:bg-accent/90 text-accent-foreground"
                                : "bg-card hover:bg-muted border-border"
                            }`}
                          >
                            {time}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {formData.selectedDate && formData.selectedTime && (
                    <div className="bg-accent/10 p-4 rounded-lg">
                      <p className="text-sm font-medium text-foreground">Selected Meeting:</p>
                      <p className="text-accent font-semibold">
                        {formData.selectedDate.toDateString()} at {formData.selectedTime}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex justify-between mt-8">
                  <Button
                    variant="outline"
                    onClick={() => setCurrentStep(1)}
                    className="border-border hover:bg-muted px-8 py-3"
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" /> Back
                  </Button>
                  <Button
                    onClick={() => setCurrentStep(3)}
                    disabled={!isStep2Valid()}
                    className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-3"
                  >
                    Continue to Payment <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </div>
            )}

            {currentStep === 3 && (
              <div>
                <StepHeader icon={CreditCard} title="Payment" description="Complete your meeting booking" />

                <div className="space-y-6">
                  <div className="bg-muted p-6 rounded-lg">
                    <h3 className="font-semibold text-foreground mb-4">Meeting Summary</h3>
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
                    <Label className="text-sm font-medium text-foreground mb-4 block">Select Payment Method *</Label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Button
                        variant={formData.paymentMethod === "razorpay" ? "default" : "outline"}
                        onClick={() => updateFormData("paymentMethod", "razorpay")}
                        className={`p-6 h-auto flex flex-col items-center space-y-2 ${
                          formData.paymentMethod === "razorpay"
                            ? "bg-primary text-primary-foreground"
                            : "bg-card hover:bg-muted border-border"
                        }`}
                      >
                        <SiRazorpay className="w-8 h-8" />
                        <div className="text-center">
                          <p className="font-semibold">Razorpay</p>
                          <p className="text-sm opacity-80">₹50 INR</p>
                        </div>
                      </Button>

                      <Button
                        variant={formData.paymentMethod === "paypal" ? "default" : "outline"}
                        onClick={() => updateFormData("paymentMethod", "paypal")}
                        className={`p-6 h-auto flex flex-col items-center space-y-2 ${
                          formData.paymentMethod === "paypal"
                            ? "bg-primary text-primary-foreground"
                            : "bg-card hover:bg-muted border-border"
                        }`}
                      >
                        <FaPaypal className="w-8 h-8" />
                        <div className="text-center">
                          <p className="font-semibold">PayPal</p>
                          <p className="text-sm opacity-80">$10 USD</p>
                        </div>
                      </Button>
                    </div>
                  </div>

                  <div className="bg-accent/10 p-4 rounded-lg">
                    <p className="text-xs text-muted-foreground text-center">
                      🔒 Your payment information is secure and encrypted
                    </p>
                  </div>
                </div>

                <div className="flex justify-between mt-8">
                  <Button
                    variant="outline"
                    onClick={() => setCurrentStep(2)}
                    className="border-border hover:bg-muted px-8 py-3"
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" /> Back
                  </Button>
                  <Button
                    onClick={handlePayment}
                    disabled={!formData.paymentMethod || isLoading}
                    className="bg-accent hover:bg-accent/90 text-accent-foreground px-8 py-3"
                  >
                    {isLoading ? "Processing..." : "Pay Now"}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Load Razorpay script */}
      <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
    </div>
  )
}
