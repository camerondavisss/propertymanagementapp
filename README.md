# Nova Scotia Property Management Application

A comprehensive, modern property management application built specifically for Nova Scotia landlords and property managers. This full-stack application streamlines rent collection, maintenance tracking, lease management, and ensures compliance with Nova Scotia's Residential Tenancies Act.

## Features

### Core Features

- **Multi-Tenant Architecture**: Supports multiple organizations with complete data isolation
- **Role-Based Access Control**: Admin, Owner, Tenant, and Maintenance staff roles with appropriate permissions
- **Property & Unit Management**: Manage unlimited properties and units with detailed tracking
- **Tenant Management**: Complete tenant profiles with background checks and document storage
- **Lease Management**: Digital lease agreements with full lifecycle tracking

### Payment Processing

- **Stripe Integration**: Accept rent payments online with credit/debit cards
- **Automated Payment Tracking**: Real-time payment status and history
- **Payment Reminders**: Automated notifications for upcoming and overdue payments
- **Multiple Payment Methods**: Stripe, bank transfers, e-transfers, cash, and checks

### Maintenance Management

- **Tenant Request Portal**: Easy-to-use interface for submitting maintenance requests
- **Photo Uploads**: Attach images to maintenance requests
- **Priority & Category Tracking**: Organize requests by urgency and type
- **Assignment Workflow**: Assign requests to maintenance staff
- **Status Tracking**: Monitor requests from submission to completion

### Financial Reporting

- **Income/Expense Tracking**: Comprehensive financial transaction management
- **Category-Based Reporting**: Detailed breakdowns by transaction category
- **QuickBooks Integration**: (Ready for implementation) Sync transactions with QuickBooks Online
- **Owner Dashboards**: Financial transparency for property owners

### Nova Scotia Compliance

- **Security Deposit Tracking**: Track deposits with automatic interest calculations
- **Rent Increase Workflow**: Ensure compliance with 90-day notice requirements
- **Compliance Notices**: Template system for regulatory notices
- **Audit Trail**: Complete history of all compliance-related actions

## Tech Stack

- **Frontend**: Next.js 14 with App Router, React, TypeScript
- **Styling**: Tailwind CSS with shadcn/ui components
- **Backend**: Next.js API Routes
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: NextAuth.js with JWT sessions
- **Payments**: Stripe
- **File Storage**: Vercel Blob (configurable)

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL database
- Stripe account (for payment processing)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd propertymanagementapp
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**

   Update the `.env` file with your values:

   ```env
   # Database
   DATABASE_URL="postgresql://user:password@localhost:5432/propertymanagement?schema=public"

   # NextAuth.js
   NEXTAUTH_SECRET="generate-a-secure-random-string"
   NEXTAUTH_URL="http://localhost:3000"

   # Stripe
   STRIPE_SECRET_KEY="sk_test_..."
   NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."
   STRIPE_WEBHOOK_SECRET="whsec_..."

   # Vercel Blob (optional)
   BLOB_READ_WRITE_TOKEN="your_blob_token"

   # Email (optional)
   EMAIL_FROM="noreply@yourapp.com"
   SMTP_HOST="smtp.gmail.com"
   SMTP_PORT="587"
   SMTP_USER="your_email@gmail.com"
   SMTP_PASSWORD="your_app_password"

   # App Configuration
   NEXT_PUBLIC_APP_NAME="Nova Scotia Property Management"
   NEXT_PUBLIC_APP_URL="http://localhost:3000"
   ```

4. **Set up the database**

   ```bash
   # Generate Prisma client
   npx prisma generate

   # Run database migrations
   npx prisma migrate dev --name init

   # (Optional) Seed the database
   npx prisma db seed
   ```

5. **Run the development server**
   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

### Creating Your First User

1. Navigate to [http://localhost:3000/register](http://localhost:3000/register)
2. Fill in the registration form:
   - **Name**: Your full name
   - **Email**: Your email address
   - **Password**: Minimum 6 characters
   - **Organization Name**: Your property management company
   - **Account Type**: Choose Admin for full access
3. Click "Create account"
4. Sign in at [http://localhost:3000/login](http://localhost:3000/login)

## Usage

### For Property Managers (Admin Role)

1. **Add Properties**
   - Navigate to Dashboard → Properties → Add Property
   - Fill in property details, address, and type
   - Add units to the property

2. **Add Tenants**
   - Go to Dashboard → Tenants → Add Tenant
   - Create tenant profile with contact information
   - Upload required documents

3. **Create Leases**
   - Navigate to Dashboard → Leases → Create Lease
   - Select property, unit, and tenant
   - Set lease terms, rent amount, and dates
   - Upload signed lease agreement

4. **Manage Payments**
   - View all payments in Dashboard → Payments
   - Create payment schedules for tenants
   - Track payment status and history

5. **Handle Maintenance**
   - Monitor requests in Dashboard → Maintenance
   - Assign requests to maintenance staff
   - Update status and track completion

### For Property Owners

- View portfolio performance in the dashboard
- Monitor rental income and expenses
- Access financial reports
- Track maintenance across properties

### For Tenants

- Pay rent online via Stripe
- Submit maintenance requests with photos
- View payment history
- Access lease information

## Stripe Setup

1. **Create a Stripe account** at [stripe.com](https://stripe.com)

2. **Get API keys**
   - Dashboard → Developers → API keys
   - Copy Secret key and Publishable key to `.env`

3. **Set up webhook**
   - Dashboard → Developers → Webhooks
   - Add endpoint: `https://yourdomain.com/api/payments/webhook`
   - Select events: `checkout.session.completed`, `payment_intent.payment_failed`
   - Copy webhook secret to `.env`

4. **Test mode**: Use test card `4242 4242 4242 4242` with any future expiry and CVC

## Database Schema

The application uses a comprehensive database schema with the following main models:

- **Organization**: Multi-tenant support
- **User**: Authentication and user management
- **Property**: Property information and details
- **Unit**: Individual rental units within properties
- **Tenant**: Tenant profiles and information
- **Lease**: Lease agreements and terms
- **Payment**: Rent payments and transactions
- **MaintenanceRequest**: Maintenance tracking
- **FinancialTransaction**: Income and expenses
- **SecurityDeposit**: NS-specific deposit tracking
- **RentIncrease**: NS-specific rent increase workflow
- **ComplianceNotice**: Regulatory compliance notices

## Nova Scotia Compliance Features

### Security Deposits

- Automatic interest calculation on deposits
- Tracking of deposit status (held, returned, disputed)
- Interest rate and accrual tracking
- Return date and deduction management

### Rent Increases

- 90-day notice requirement enforcement
- Percentage and amount tracking
- Status workflow (draft, notice sent, approved, effective)
- Compliance checking before approval

### Compliance Notices

- Template system for standard notices
- Type tracking (rent increase, termination, entry, etc.)
- Delivery confirmation
- Document storage

## API Routes

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/[...nextauth]` - NextAuth.js handlers

### Properties
- `GET /api/properties` - List properties
- `POST /api/properties` - Create property

### Payments
- `GET /api/payments` - List payments
- `POST /api/payments` - Create payment
- `POST /api/payments/checkout` - Create Stripe checkout
- `POST /api/payments/webhook` - Stripe webhook handler

### Maintenance
- `GET /api/maintenance` - List maintenance requests
- `POST /api/maintenance` - Create request
- `PATCH /api/maintenance` - Update request status

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Connect your repository to Vercel
3. Set environment variables in Vercel dashboard
4. Deploy

### Database Migration

```bash
# Production migration
npx prisma migrate deploy
```

### Environment Variables

Ensure all environment variables are set in your production environment, especially:
- `DATABASE_URL` (use connection pooling for serverless)
- `NEXTAUTH_SECRET` (generate a strong secret)
- `NEXTAUTH_URL` (your production domain)
- Stripe keys (use production keys)

## Development

### Running Tests

```bash
npm test
```

### Database Management

```bash
# View database in Prisma Studio
npx prisma studio

# Reset database (development only)
npx prisma migrate reset

# Create a new migration
npx prisma migrate dev --name your_migration_name
```

### Code Quality

```bash
# Run ESLint
npm run lint

# Fix linting issues
npm run lint --fix
```

## Future Enhancements

- [ ] QuickBooks Online integration implementation
- [ ] Email notification system with templates
- [ ] Advanced reporting with charts (Recharts)
- [ ] Document management with Vercel Blob
- [ ] Mobile app (React Native)
- [ ] SMS notifications
- [ ] Automated late fee calculations
- [ ] Lease renewal automation
- [ ] Multi-language support (English/French)
- [ ] API for third-party integrations

## License

Proprietary - All rights reserved

## Support

For support, email support@yourapp.com or open an issue in the repository.

## Acknowledgments

- Built with [Next.js](https://nextjs.org/)
- UI components from [shadcn/ui](https://ui.shadcn.com/)
- Database ORM by [Prisma](https://www.prisma.io/)
- Payment processing by [Stripe](https://stripe.com/)
