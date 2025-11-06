import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { DashboardLayout } from "@/components/dashboard-layout"
import prisma from "@/lib/prisma"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Shield, DollarSign, TrendingUp, FileText } from "lucide-react"

export default async function CompliancePage() {
  const session = await auth()

  if (!session?.user) {
    redirect("/login")
  }

  const { user } = session

  if (user.role !== "ADMIN") {
    redirect("/dashboard")
  }

  // Fetch compliance data
  const [securityDeposits, rentIncreases, complianceNotices] = await Promise.all([
    prisma.securityDeposit.findMany({
      where: {
        lease: {
          unit: {
            property: {
              organizationId: user.organizationId
            }
          }
        }
      },
      include: {
        lease: {
          include: {
            unit: {
              include: {
                property: true
              }
            },
            tenant: {
              include: {
                user: {
                  select: {
                    name: true,
                    email: true
                  }
                }
              }
            }
          }
        }
      },
      orderBy: {
        depositDate: "desc"
      }
    }),
    prisma.rentIncrease.findMany({
      where: {
        lease: {
          unit: {
            property: {
              organizationId: user.organizationId
            }
          }
        }
      },
      include: {
        lease: {
          include: {
            unit: {
              include: {
                property: true
              }
            },
            tenant: {
              include: {
                user: {
                  select: {
                    name: true,
                    email: true
                  }
                }
              }
            }
          }
        }
      },
      orderBy: {
        effectiveDate: "desc"
      }
    }),
    prisma.complianceNotice.findMany({
      where: {
        organizationId: user.organizationId
      },
      orderBy: {
        createdAt: "desc"
      },
      take: 20
    })
  ])

  const totalDepositsHeld = securityDeposits
    .filter(d => d.status === "HELD")
    .reduce((sum, d) => sum + Number(d.amount), 0)

  const totalInterestAccrued = securityDeposits
    .reduce((sum, d) => sum + Number(d.interestAccrued), 0)

  return (
    <DashboardLayout user={user}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Nova Scotia Compliance</h1>
          <p className="text-gray-600">
            Manage security deposits, rent increases, and compliance notices
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Security Deposits</CardTitle>
              <Shield className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{securityDeposits.length}</div>
              <p className="text-xs text-gray-600">Total deposits tracked</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Deposits Held</CardTitle>
              <DollarSign className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                ${totalDepositsHeld.toLocaleString()}
              </div>
              <p className="text-xs text-gray-600">Currently held</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Interest Accrued</CardTitle>
              <TrendingUp className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                ${totalInterestAccrued.toLocaleString()}
              </div>
              <p className="text-xs text-gray-600">On deposits</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Rent Increases</CardTitle>
              <FileText className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{rentIncreases.length}</div>
              <p className="text-xs text-gray-600">Total processed</p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="deposits" className="space-y-4">
          <TabsList>
            <TabsTrigger value="deposits">Security Deposits</TabsTrigger>
            <TabsTrigger value="increases">Rent Increases</TabsTrigger>
            <TabsTrigger value="notices">Compliance Notices</TabsTrigger>
          </TabsList>

          <TabsContent value="deposits" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Security Deposit Tracking</CardTitle>
                <CardDescription>
                  NS requires interest to be paid on security deposits
                </CardDescription>
              </CardHeader>
              <CardContent>
                {securityDeposits.length === 0 ? (
                  <div className="text-center py-8 text-gray-600">
                    No security deposits tracked
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Tenant</TableHead>
                        <TableHead>Property</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Interest Accrued</TableHead>
                        <TableHead>Deposit Date</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {securityDeposits.map((deposit) => (
                        <TableRow key={deposit.id}>
                          <TableCell className="font-medium">
                            {deposit.lease.tenant.user.name}
                          </TableCell>
                          <TableCell>
                            {deposit.lease.unit.property.name}
                            <div className="text-sm text-gray-600">
                              Unit {deposit.lease.unit.unitNumber}
                            </div>
                          </TableCell>
                          <TableCell>${Number(deposit.amount).toLocaleString()}</TableCell>
                          <TableCell className="text-green-600">
                            ${Number(deposit.interestAccrued).toLocaleString()}
                          </TableCell>
                          <TableCell>
                            {new Date(deposit.depositDate).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={deposit.status === "HELD" ? "default" : "secondary"}
                            >
                              {deposit.status}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="increases" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Rent Increase History</CardTitle>
                <CardDescription>
                  NS requires 90 days notice for rent increases
                </CardDescription>
              </CardHeader>
              <CardContent>
                {rentIncreases.length === 0 ? (
                  <div className="text-center py-8 text-gray-600">
                    No rent increases processed
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Tenant</TableHead>
                        <TableHead>Property</TableHead>
                        <TableHead>Current Rent</TableHead>
                        <TableHead>New Rent</TableHead>
                        <TableHead>Increase</TableHead>
                        <TableHead>Effective Date</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rentIncreases.map((increase) => (
                        <TableRow key={increase.id}>
                          <TableCell className="font-medium">
                            {increase.lease.tenant.user.name}
                          </TableCell>
                          <TableCell>
                            {increase.lease.unit.property.name}
                            <div className="text-sm text-gray-600">
                              Unit {increase.lease.unit.unitNumber}
                            </div>
                          </TableCell>
                          <TableCell>
                            ${Number(increase.currentRent).toLocaleString()}
                          </TableCell>
                          <TableCell>
                            ${Number(increase.newRent).toLocaleString()}
                          </TableCell>
                          <TableCell className="text-orange-600">
                            +{Number(increase.increasePercent).toFixed(1)}%
                          </TableCell>
                          <TableCell>
                            {new Date(increase.effectiveDate).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <Badge>{increase.status.replace(/_/g, " ")}</Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notices" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Compliance Notices</CardTitle>
                <CardDescription>
                  Track all compliance-related communications
                </CardDescription>
              </CardHeader>
              <CardContent>
                {complianceNotices.length === 0 ? (
                  <div className="text-center py-8 text-gray-600">
                    No compliance notices sent
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Type</TableHead>
                        <TableHead>Recipient</TableHead>
                        <TableHead>Subject</TableHead>
                        <TableHead>Sent Date</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {complianceNotices.map((notice) => (
                        <TableRow key={notice.id}>
                          <TableCell>
                            <Badge variant="outline">
                              {notice.type.replace(/_/g, " ")}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {notice.recipientName}
                            <div className="text-sm text-gray-600">
                              {notice.recipientEmail}
                            </div>
                          </TableCell>
                          <TableCell className="font-medium">{notice.subject}</TableCell>
                          <TableCell>
                            {notice.sentDate
                              ? new Date(notice.sentDate).toLocaleDateString()
                              : "Not sent"}
                          </TableCell>
                          <TableCell>
                            <Badge>{notice.status}</Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  )
}
