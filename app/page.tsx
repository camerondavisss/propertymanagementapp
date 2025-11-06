import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <h1 className="text-2xl font-bold text-blue-600">NS Property Management</h1>
          <div className="flex gap-4">
            <Link href="/login">
              <Button variant="ghost">Sign In</Button>
            </Link>
            <Link href="/register">
              <Button>Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20 text-center">
        <h2 className="text-5xl font-bold tracking-tight text-gray-900 sm:text-6xl">
          Property Management
          <span className="block text-blue-600">Made Simple</span>
        </h2>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-gray-600">
          The complete solution for Nova Scotia landlords and property managers.
          Streamline rent collection, maintenance requests, and compliance with ease.
        </p>
        <div className="mt-10 flex justify-center gap-4">
          <Link href="/register">
            <Button size="lg" className="text-lg">
              Start Free Trial
            </Button>
          </Link>
          <Link href="/login">
            <Button size="lg" variant="outline" className="text-lg">
              Sign In
            </Button>
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="container mx-auto px-4 py-20">
        <h3 className="mb-12 text-center text-3xl font-bold text-gray-900">
          Everything You Need
        </h3>
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Online Rent Collection</CardTitle>
              <CardDescription>
                Accept rent payments online with automatic reminders and tracking
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>✓ Stripe integration</li>
                <li>✓ Automated payment reminders</li>
                <li>✓ Complete payment history</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Maintenance Management</CardTitle>
              <CardDescription>
                Centralized maintenance request tracking with photo uploads
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>✓ Tenant request portal</li>
                <li>✓ Photo attachments</li>
                <li>✓ Assignment workflow</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>NS Compliance</CardTitle>
              <CardDescription>
                Nova Scotia-specific features for regulatory compliance
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>✓ Security deposit tracking</li>
                <li>✓ Rent increase workflow</li>
                <li>✓ Compliance notices</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Financial Reporting</CardTitle>
              <CardDescription>
                Comprehensive reports for owners with QuickBooks integration
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>✓ Income/expense tracking</li>
                <li>✓ QuickBooks sync</li>
                <li>✓ Owner dashboards</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Lease Management</CardTitle>
              <CardDescription>
                Digital lease agreements with document storage
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>✓ Lease templates</li>
                <li>✓ Document management</li>
                <li>✓ Renewal tracking</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Multi-Property Support</CardTitle>
              <CardDescription>
                Manage unlimited properties and units from one dashboard
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>✓ Portfolio overview</li>
                <li>✓ Multi-tenant support</li>
                <li>✓ Role-based access</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-blue-600 py-20 text-white">
        <div className="container mx-auto px-4 text-center">
          <h3 className="text-3xl font-bold">Ready to get started?</h3>
          <p className="mt-4 text-lg text-blue-100">
            Join Nova Scotia property managers who trust our platform
          </p>
          <Link href="/register">
            <Button size="lg" variant="secondary" className="mt-8">
              Create Your Account
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-gray-50 py-8">
        <div className="container mx-auto px-4 text-center text-sm text-gray-600">
          <p>&copy; 2025 NS Property Management. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
