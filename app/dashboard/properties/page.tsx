import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { DashboardLayout } from "@/components/dashboard-layout"
import prisma from "@/lib/prisma"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Building2, MapPin, Plus } from "lucide-react"

export default async function PropertiesPage() {
  const session = await auth()

  if (!session?.user) {
    redirect("/login")
  }

  const { user } = session

  if (user.role !== "ADMIN" && user.role !== "OWNER") {
    redirect("/dashboard")
  }

  const properties = await prisma.property.findMany({
    where: user.role === "OWNER"
      ? { ownerId: user.id }
      : { organizationId: user.organizationId },
    include: {
      units: {
        include: {
          leases: {
            where: { status: "ACTIVE" }
          }
        }
      },
      owner: {
        select: {
          name: true,
          email: true
        }
      }
    },
    orderBy: {
      createdAt: "desc"
    }
  })

  return (
    <DashboardLayout user={user}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Properties</h1>
            <p className="text-gray-600">Manage your property portfolio</p>
          </div>
          <Link href="/dashboard/properties/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Property
            </Button>
          </Link>
        </div>

        {properties.length === 0 ? (
          <Card className="p-12 text-center">
            <Building2 className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-4 text-lg font-medium">No properties yet</h3>
            <p className="mt-2 text-sm text-gray-600">
              Get started by adding your first property.
            </p>
            <Link href="/dashboard/properties/new">
              <Button className="mt-4">
                <Plus className="mr-2 h-4 w-4" />
                Add Property
              </Button>
            </Link>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {properties.map((property) => {
              const totalUnits = property.units.length
              const occupiedUnits = property.units.filter(u => u.leases.length > 0).length
              const occupancyRate = totalUnits > 0
                ? Math.round((occupiedUnits / totalUnits) * 100)
                : 0

              return (
                <Link key={property.id} href={`/dashboard/properties/${property.id}`}>
                  <Card className="overflow-hidden transition-shadow hover:shadow-lg">
                    {property.imageUrl && (
                      <div className="aspect-video bg-gray-200">
                        <img
                          src={property.imageUrl}
                          alt={property.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    <div className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg">{property.name}</h3>
                          <div className="mt-1 flex items-center gap-1 text-sm text-gray-600">
                            <MapPin className="h-4 w-4" />
                            <span>{property.city}, {property.province}</span>
                          </div>
                        </div>
                        <Badge variant={occupancyRate >= 90 ? "default" : "secondary"}>
                          {occupancyRate}% Occupied
                        </Badge>
                      </div>

                      <div className="mt-4 space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Type:</span>
                          <span className="font-medium">
                            {property.type.replace(/_/g, " ")}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Units:</span>
                          <span className="font-medium">
                            {occupiedUnits}/{totalUnits}
                          </span>
                        </div>
                        {user.role === "ADMIN" && (
                          <div className="flex justify-between">
                            <span className="text-gray-600">Owner:</span>
                            <span className="font-medium">{property.owner.name}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
