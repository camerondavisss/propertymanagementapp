import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { DashboardLayout } from "@/components/dashboard-layout"
import prisma from "@/lib/prisma"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Building2, Users, DollarSign, Wrench, TrendingUp, AlertCircle } from "lucide-react"

export default async function DashboardPage() {
  const session = await auth()

  if (!session?.user) {
    redirect("/login")
  }

  const { user } = session

  // Fetch data based on user role
  let stats = null

  if (user.role === "ADMIN" || user.role === "OWNER") {
    const [properties, units, leases, recentPayments, maintenanceRequests] = await Promise.all([
      prisma.property.count({
        where: user.role === "OWNER" ? { ownerId: user.id } : { organizationId: user.organizationId }
      }),
      prisma.unit.count({
        where: {
          property: user.role === "OWNER"
            ? { ownerId: user.id }
            : { organizationId: user.organizationId }
        }
      }),
      prisma.lease.count({
        where: {
          status: "ACTIVE",
          unit: {
            property: user.role === "OWNER"
              ? { ownerId: user.id }
              : { organizationId: user.organizationId }
          }
        }
      }),
      prisma.payment.aggregate({
        where: {
          paidDate: {
            gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
          },
          status: "PAID",
          lease: {
            unit: {
              property: user.role === "OWNER"
                ? { ownerId: user.id }
                : { organizationId: user.organizationId }
            }
          }
        },
        _sum: {
          amount: true
        }
      }),
      prisma.maintenanceRequest.count({
        where: {
          status: {
            in: ["SUBMITTED", "ACKNOWLEDGED", "IN_PROGRESS"]
          },
          unit: {
            property: user.role === "OWNER"
              ? { ownerId: user.id }
              : { organizationId: user.organizationId }
          }
        }
      })
    ])

    const occupancyRate = units > 0 ? ((leases / units) * 100).toFixed(1) : "0"

    stats = {
      properties,
      units,
      leases,
      monthlyRevenue: recentPayments._sum.amount || 0,
      occupancyRate,
      maintenanceRequests
    }
  } else if (user.role === "TENANT") {
    const tenantProfile = await prisma.tenant.findUnique({
      where: { userId: user.id },
      include: {
        leases: {
          where: { status: "ACTIVE" },
          include: {
            unit: {
              include: {
                property: true
              }
            },
            payments: {
              where: {
                dueDate: {
                  gte: new Date()
                },
                status: "PENDING"
              },
              orderBy: {
                dueDate: "asc"
              },
              take: 1
            }
          }
        },
        maintenanceRequests: {
          where: {
            status: {
              not: "COMPLETED"
            }
          }
        }
      }
    })

    stats = {
      activeLease: tenantProfile?.leases[0] || null,
      nextPayment: tenantProfile?.leases[0]?.payments[0] || null,
      maintenanceRequests: tenantProfile?.maintenanceRequests.length || 0
    }
  }

  return (
    <DashboardLayout user={user}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-gray-600">
            Welcome back, {user.name || user.email}
          </p>
        </div>

        {/* Admin/Owner Dashboard */}
        {(user.role === "ADMIN" || user.role === "OWNER") && stats && (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Properties</CardTitle>
                  <Building2 className="h-4 w-4 text-gray-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.properties}</div>
                  <p className="text-xs text-gray-600">
                    {stats.units} total units
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Leases</CardTitle>
                  <Users className="h-4 w-4 text-gray-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.leases}</div>
                  <p className="text-xs text-gray-600">
                    {stats.occupancyRate}% occupancy
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
                  <DollarSign className="h-4 w-4 text-gray-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    ${Number(stats.monthlyRevenue).toLocaleString()}
                  </div>
                  <p className="text-xs text-gray-600">
                    This month
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Open Requests</CardTitle>
                  <Wrench className="h-4 w-4 text-gray-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.maintenanceRequests}</div>
                  <p className="text-xs text-gray-600">
                    Maintenance requests
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                  <CardDescription>Common tasks and shortcuts</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <a
                    href="/dashboard/properties/new"
                    className="block rounded-lg border p-3 hover:bg-gray-50 transition-colors"
                  >
                    <div className="font-medium">Add New Property</div>
                    <div className="text-sm text-gray-600">Create a new property listing</div>
                  </a>
                  <a
                    href="/dashboard/tenants/new"
                    className="block rounded-lg border p-3 hover:bg-gray-50 transition-colors"
                  >
                    <div className="font-medium">Add Tenant</div>
                    <div className="text-sm text-gray-600">Onboard a new tenant</div>
                  </a>
                  <a
                    href="/dashboard/leases/new"
                    className="block rounded-lg border p-3 hover:bg-gray-50 transition-colors"
                  >
                    <div className="font-medium">Create Lease</div>
                    <div className="text-sm text-gray-600">Generate a new lease agreement</div>
                  </a>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Activity</CardTitle>
                  <CardDescription>Latest updates and notifications</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="rounded-full bg-blue-100 p-2">
                        <DollarSign className="h-4 w-4 text-blue-600" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium">Payment received</p>
                        <p className="text-xs text-gray-600">View recent payments</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="rounded-full bg-orange-100 p-2">
                        <Wrench className="h-4 w-4 text-orange-600" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium">Maintenance requests pending</p>
                        <p className="text-xs text-gray-600">{stats.maintenanceRequests} open requests</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </>
        )}

        {/* Tenant Dashboard */}
        {user.role === "TENANT" && stats && (
          <>
            {stats.activeLease ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Your Property</CardTitle>
                    <Building2 className="h-4 w-4 text-gray-600" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-lg font-bold">{stats.activeLease.unit.property.name}</div>
                    <p className="text-sm text-gray-600">
                      Unit {stats.activeLease.unit.unitNumber}
                    </p>
                    <p className="text-xs text-gray-600 mt-1">
                      {stats.activeLease.unit.property.address}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Next Payment</CardTitle>
                    <DollarSign className="h-4 w-4 text-gray-600" />
                  </CardHeader>
                  <CardContent>
                    {stats.nextPayment ? (
                      <>
                        <div className="text-2xl font-bold">
                          ${Number(stats.nextPayment.amount).toLocaleString()}
                        </div>
                        <p className="text-xs text-gray-600">
                          Due {new Date(stats.nextPayment.dueDate).toLocaleDateString()}
                        </p>
                      </>
                    ) : (
                      <div className="text-sm text-gray-600">No pending payments</div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Maintenance</CardTitle>
                    <Wrench className="h-4 w-4 text-gray-600" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stats.maintenanceRequests}</div>
                    <p className="text-xs text-gray-600">
                      Open requests
                    </p>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle>No Active Lease</CardTitle>
                  <CardDescription>
                    You don't have an active lease at the moment.
                  </CardDescription>
                </CardHeader>
              </Card>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <a
                    href="/dashboard/payments"
                    className="block rounded-lg border p-3 hover:bg-gray-50 transition-colors"
                  >
                    <div className="font-medium">Pay Rent</div>
                    <div className="text-sm text-gray-600">Make a payment online</div>
                  </a>
                  <a
                    href="/dashboard/maintenance/new"
                    className="block rounded-lg border p-3 hover:bg-gray-50 transition-colors"
                  >
                    <div className="font-medium">Submit Maintenance Request</div>
                    <div className="text-sm text-gray-600">Report an issue</div>
                  </a>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Lease Information</CardTitle>
                </CardHeader>
                <CardContent>
                  {stats.activeLease ? (
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Start Date:</span>
                        <span className="font-medium">
                          {new Date(stats.activeLease.startDate).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">End Date:</span>
                        <span className="font-medium">
                          {new Date(stats.activeLease.endDate).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Monthly Rent:</span>
                        <span className="font-medium">
                          ${Number(stats.activeLease.monthlyRent).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-600">No active lease</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  )
}
