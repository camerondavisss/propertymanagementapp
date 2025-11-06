"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DollarSign, CreditCard, Calendar } from "lucide-react"
import { toast } from "sonner"

interface Payment {
  id: string
  amount: number
  type: string
  status: string
  dueDate: string
  paidDate: string | null
  method: string | null
  lease: {
    unit: {
      unitNumber: string
      property: {
        name: string
      }
    }
  }
  tenant: {
    user: {
      name: string
      email: string
    }
  }
}

export default function PaymentsPage() {
  const { data: session } = useSession()
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [processingPayment, setProcessingPayment] = useState<string | null>(null)

  useEffect(() => {
    fetchPayments()
  }, [])

  const fetchPayments = async () => {
    try {
      const response = await fetch("/api/payments")
      if (response.ok) {
        const data = await response.json()
        setPayments(data)
      }
    } catch (error) {
      toast.error("Failed to load payments")
    } finally {
      setLoading(false)
    }
  }

  const handlePayNow = async (paymentId: string) => {
    setProcessingPayment(paymentId)
    try {
      const response = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentId }),
      })

      if (response.ok) {
        const { url } = await response.json()
        window.location.href = url
      } else {
        toast.error("Failed to create checkout session")
      }
    } catch (error) {
      toast.error("Payment processing failed")
    } finally {
      setProcessingPayment(null)
    }
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      PAID: "default",
      PENDING: "secondary",
      LATE: "destructive",
      FAILED: "destructive",
    }
    return <Badge variant={variants[status] || "outline"}>{status}</Badge>
  }

  if (!session?.user) {
    return null
  }

  const upcomingPayments = payments.filter(p =>
    p.status === "PENDING" && new Date(p.dueDate) >= new Date()
  )
  const overduePayments = payments.filter(p =>
    p.status === "PENDING" && new Date(p.dueDate) < new Date()
  )
  const paidPayments = payments.filter(p => p.status === "PAID")

  const totalPaid = paidPayments.reduce((sum, p) => sum + Number(p.amount), 0)
  const totalPending = upcomingPayments.reduce((sum, p) => sum + Number(p.amount), 0)
  const totalOverdue = overduePayments.reduce((sum, p) => sum + Number(p.amount), 0)

  return (
    <DashboardLayout user={session.user}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Payments</h1>
          <p className="text-gray-600">Manage rent payments and payment history</p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Paid</CardTitle>
              <DollarSign className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                ${totalPaid.toLocaleString()}
              </div>
              <p className="text-xs text-gray-600">{paidPayments.length} payments</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Upcoming</CardTitle>
              <Calendar className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                ${totalPending.toLocaleString()}
              </div>
              <p className="text-xs text-gray-600">{upcomingPayments.length} payments</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Overdue</CardTitle>
              <CreditCard className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                ${totalOverdue.toLocaleString()}
              </div>
              <p className="text-xs text-gray-600">{overduePayments.length} payments</p>
            </CardContent>
          </Card>
        </div>

        {overduePayments.length > 0 && (
          <Card className="border-red-200 bg-red-50">
            <CardHeader>
              <CardTitle className="text-red-700">Overdue Payments</CardTitle>
              <CardDescription>These payments are past their due date</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {overduePayments.map((payment) => (
                  <div
                    key={payment.id}
                    className="flex items-center justify-between rounded-lg bg-white p-3"
                  >
                    <div>
                      <div className="font-medium">${Number(payment.amount).toLocaleString()}</div>
                      <div className="text-sm text-gray-600">
                        Due {new Date(payment.dueDate).toLocaleDateString()}
                      </div>
                    </div>
                    {session.user.role === "TENANT" && (
                      <Button
                        onClick={() => handlePayNow(payment.id)}
                        disabled={processingPayment === payment.id}
                      >
                        {processingPayment === payment.id ? "Processing..." : "Pay Now"}
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Payment History</CardTitle>
            <CardDescription>All your rent payments and transactions</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8 text-gray-600">Loading payments...</div>
            ) : payments.length === 0 ? (
              <div className="text-center py-8 text-gray-600">No payments found</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Property</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    {session.user.role === "TENANT" && <TableHead>Action</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((payment) => (
                    <TableRow key={payment.id}>
                      <TableCell>
                        {new Date(payment.paidDate || payment.dueDate).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        {payment.lease.unit.property.name}
                        <div className="text-sm text-gray-600">
                          Unit {payment.lease.unit.unitNumber}
                        </div>
                      </TableCell>
                      <TableCell>{payment.type.replace(/_/g, " ")}</TableCell>
                      <TableCell>${Number(payment.amount).toLocaleString()}</TableCell>
                      <TableCell>{getStatusBadge(payment.status)}</TableCell>
                      {session.user.role === "TENANT" && (
                        <TableCell>
                          {payment.status === "PENDING" && (
                            <Button
                              size="sm"
                              onClick={() => handlePayNow(payment.id)}
                              disabled={processingPayment === payment.id}
                            >
                              {processingPayment === payment.id ? "..." : "Pay"}
                            </Button>
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
