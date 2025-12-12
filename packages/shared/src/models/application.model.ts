export interface Application {
  id: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  vehicleId: string;
  vehicle?: Product;
  offerId: string;
  offer?: Offer;
  status: ApplicationStatus;
  loanAmount: number;
  downPayment: number;
  installmentPlan?: InstallmentPlan;
  documents?: Document[];
  paymentHistory?: Payment[];
  createdAt: string;
  updatedAt: string;
  submissionDate?: string;
  contractGenerated?: boolean;
  contractSigned?: boolean;
  contractData?: any; // ContractFormData from ContractGenerationForm
  contractReviewComments?: string; // Comments from admin review
  contractReviewDate?: string; // Date of review
  contractSignature?: string; // Customer's signature
  cancelledByCustomer?: boolean; // True if cancelled by customer
  cancelledAt?: string; // Date when application was cancelled
  bloxMembership?: BloxMembership;
}

export interface BloxMembership {
  isActive: boolean;
  membershipType: 'monthly' | 'yearly';
  purchasedDate: string;
  cost: number;
  nextBillingDate?: string; // For monthly memberships
  renewalDate?: string; // For yearly memberships
}

export interface PaymentDeferral {
  id: string;
  paymentId: string;
  applicationId: string;
  originalDueDate: string;
  deferredToDate: string;
  deferredDate: string; // when customer requested deferral
  reason?: string;
  year: number; // Calendar year for tracking 3 per year limit
}

export type ApplicationStatus =
  | 'draft'
  | 'active'
  | 'completed'
  | 'under_review'
  | 'rejected'
  | 'contract_signing_required'
  | 'resubmission_required'
  | 'contracts_submitted'
  | 'contract_under_review'
  | 'down_payment_required'
  | 'down_payment_submitted'
  | 'submission_cancelled';

export interface CustomerInformation {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  nationality: string;
  address: Address;
  employment: EmploymentInfo;
  income: IncomeInfo;
}

export interface Address {
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface EmploymentInfo {
  company: string;
  position: string;
  employmentType: string;
  employmentDuration: string;
  salary: number;
}

export interface IncomeInfo {
  monthlyIncome: number;
  otherIncome?: number;
  totalIncome: number;
}

export interface InstallmentPlan {
  tenure: string;
  interval: string;
  monthlyAmount: number;
  totalAmount: number;
  schedule: PaymentSchedule[];
}

export interface PaymentSchedule {
  dueDate: string;
  amount: number;
  status: PaymentStatus;
  paidDate?: string;
}

export type PaymentStatus = 'due' | 'active' | 'paid' | 'unpaid' | 'partially_paid' | 'upcoming';

export interface Document {
  id: string;
  name: string;
  type: string;
  category: string;
  url: string;
  uploadedAt: string;
}

export interface Payment {
  id: string;
  amount: number;
  type: string;
  status: PaymentStatus;
  date: string;
  receipt?: string;
}
