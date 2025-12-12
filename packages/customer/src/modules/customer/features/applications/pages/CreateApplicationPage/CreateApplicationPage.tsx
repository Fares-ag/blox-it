import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Divider,
  Checkbox,
  FormControlLabel,
  Link,
  Tabs,
  Tab,
  IconButton,
  InputAdornment,
  Alert,
} from '@mui/material';
import { Button } from '@shared/components';
import {
  ArrowBack,
  Person,
  Email,
  CreditCard,
  Phone,
  Visibility,
  VisibilityOff,
  CloudUpload,
  Delete,
} from '@mui/icons-material';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { Input, Select, type SelectOption } from '@shared/components';
import { useAppSelector } from '../../../../store/hooks';
import type { Product } from '@shared/models/product.model';
import type { Application, ApplicationStatus } from '@shared/models/application.model';
import type { Offer } from '@shared/models/offer.model';
import { Loading, EmptyState } from '@shared/components';
import { vehicleService } from '../../../../services/vehicle.service';
import { toast } from 'react-toastify';
import moment from 'moment';
import './CreateApplicationPage.scss';

// Schema will be created dynamically based on authentication status
const createApplicationSchema = (isAuthenticated: boolean) => {
  const baseSchema = {
    firstName: yup.string().required('First name is required'),
    lastName: yup.string().required('Last name is required'),
    email: yup.string().email('Invalid email').required('Email is required'),
    nationalId: yup.string().required('National ID is required').length(11, 'National ID must be 11 digits'),
    phone: yup.string().required('Phone number is required'),
    nationality: yup.string().required('Nationality is required'),
    gender: yup.string().required('Gender is required'),
    authorizeCreditCheck: yup.boolean().default(false).oneOf([true], 'You must authorize the credit bureau check'),
    acceptTerms: yup.boolean().default(false).oneOf([true], 'You must accept the terms & conditions'),
  };

  // Only require password fields if user is not authenticated
  if (!isAuthenticated) {
    return yup.object({
      ...baseSchema,
      password: yup.string().min(8, 'Password must be at least 8 characters').required('Password is required'),
      confirmPassword: yup
        .string()
        .oneOf([yup.ref('password')], 'Passwords must match')
        .required('Please confirm your password'),
    });
  }

  return yup.object({
    ...baseSchema,
    password: yup.string(),
    confirmPassword: yup.string(),
  });
};

interface ApplicationFormData {
  firstName: string;
  lastName: string;
  email: string;
  nationalId: string;
  phone: string;
  nationality: string;
  gender: string;
  password: string;
  confirmPassword: string;
  authorizeCreditCheck: boolean;
  acceptTerms: boolean;
}

interface DocumentFile {
  id: string;
  name: string;
  file: File;
  category: string;
  url?: string;
}

const documentCategories = [
  { id: 'qatar-id', label: '1. Qatar Id', required: true },
  { id: 'bank-statement', label: '2. Bank Statement', required: true },
  { id: 'salary-certificate', label: '3. Salary Certificates', required: true },
  { id: 'additional', label: '4. Additional Documents (Optional)', required: false },
];

const nationalityOptions: SelectOption[] = [
  { value: 'qatar', label: 'Qatar' },
  { value: 'saudi-arabia', label: 'Saudi Arabia' },
  { value: 'uae', label: 'UAE' },
  { value: 'kuwait', label: 'Kuwait' },
  { value: 'bahrain', label: 'Bahrain' },
  { value: 'oman', label: 'Oman' },
  { value: 'other', label: 'Other' },
];

const genderOptions: SelectOption[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
];

export const CreateApplicationPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);
  const [vehicle, setVehicle] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [activeDocumentTab, setActiveDocumentTab] = useState(0);
  const [documents, setDocuments] = useState<Record<string, DocumentFile>>({});
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState<Record<string, boolean>>({});
  const [existingApplication, setExistingApplication] = useState<Application | null>(null);
  const [checkingApplications, setCheckingApplications] = useState(true);

  // Get data from URL params
  const vehicleId = searchParams.get('vehicleId');
  const downPayment = parseFloat(searchParams.get('downPayment') || '0');
  const termMonths = parseInt(searchParams.get('termMonths') || '0');
  const salary = parseFloat(searchParams.get('salary') || '0');
  const durationOfResidence = searchParams.get('durationOfResidence') || '';
  const monthlyLiabilities = searchParams.get('monthlyLiabilities') || '';
  const employmentType = searchParams.get('employmentType') || '';
  const hasBloxMembership = searchParams.get('hasBloxMembership') === 'true';
  const membershipType = (searchParams.get('membershipType') as 'monthly' | 'yearly') || 'monthly';
  const loanAmount = parseFloat(searchParams.get('loanAmount') || '0');
  const monthlyPayment = parseFloat(searchParams.get('monthlyPayment') || '0');
  const totalRent = parseFloat(searchParams.get('totalRent') || '0');

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
    watch,
  } = useForm<ApplicationFormData>({
    resolver: yupResolver(createApplicationSchema(isAuthenticated)),
    defaultValues: {
      firstName: user?.name?.split(' ')[0] || '',
      lastName: user?.name?.split(' ').slice(1).join(' ') || '',
      email: user?.email || '',
      nationalId: '',
      phone: '',
      nationality: '',
      gender: '',
      password: '',
      confirmPassword: '',
      authorizeCreditCheck: false,
      acceptTerms: false,
    },
  });

  const authorizeCreditCheck = watch('authorizeCreditCheck');
  const acceptTerms = watch('acceptTerms');

  // Check for existing applications that would block new application
  useEffect(() => {
    const checkExistingApplications = async () => {
      try {
        setCheckingApplications(true);
        
        // Get customer email (from form default or user)
        const customerEmail = user?.email || '';
        if (!customerEmail) {
          // Can't check without email, allow form to proceed
          setCheckingApplications(false);
          return;
        }

        // Check both localStorage sources for applications
        const customerApps = JSON.parse(localStorage.getItem('customer-applications') || '[]');
        const adminApps = JSON.parse(localStorage.getItem('applications') || '[]');
        const allApplications: Application[] = [...customerApps, ...adminApps];

        // Find applications for this customer (by email)
        const customerApplications = allApplications.filter(
          (app) => app.customerEmail.toLowerCase() === customerEmail.toLowerCase()
        );

        // Find applications that are NOT "active" or "rejected" (blocking statuses)
        // Note: 'submission_cancelled' is NOT a blocking status - users can create new applications after cancelling
        const blockingStatuses: ApplicationStatus[] = [
          'draft',
          'under_review',
          'contract_signing_required',
          'resubmission_required',
          'contracts_submitted',
          'contract_under_review',
          'down_payment_required',
          'down_payment_submitted',
          'completed', // Completed applications might also block new ones
        ];

        const blockingApplication = customerApplications.find(
          (app) => !['active', 'rejected'].includes(app.status) && blockingStatuses.includes(app.status)
        );

        if (blockingApplication) {
          setExistingApplication(blockingApplication);
        }
      } catch (error) {
        console.error('Error checking existing applications:', error);
      } finally {
        setCheckingApplications(false);
      }
    };

    checkExistingApplications();
  }, [user?.email]);

  useEffect(() => {
    if (vehicleId) {
      loadVehicle(vehicleId);
    } else {
      toast.error('Vehicle ID is required');
      navigate('/customer/vehicles');
    }
  }, [vehicleId]);

  const loadVehicle = async (id: string) => {
    try {
      setLoading(true);
      
      // Try API first
      try {
        const response = await vehicleService.getVehicleById(id);
        if (response.status === 'SUCCESS' && response.data && response.data.status === 'active') {
          setVehicle(response.data);
          return;
        }
      } catch (error) {
        // API failed, use localStorage only
        console.log('API failed, using localStorage only:', error);
      }

      // Use localStorage only - no dummy data
      const storedProducts = JSON.parse(localStorage.getItem('products') || '[]');
      const storedVehicle = storedProducts.find((p: Product) => p.id === id);

      if (storedVehicle && storedVehicle.status === 'active') {
        setVehicle(storedVehicle);
      } else {
        // No vehicle found - redirect to vehicles page
        toast.error('Vehicle not found');
        navigate('/customer/vehicles');
      }
    } catch (error: any) {
      toast.error('Failed to load vehicle details');
      navigate('/customer/vehicles');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = useCallback(
    async (category: string, file: File) => {
      // Validate file
      const maxSize = 5 * 1024 * 1024; // 5MB
      const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'application/pdf'];

      if (file.size > maxSize) {
        toast.error('File size must be less than 5MB');
        return;
      }

      if (!allowedTypes.includes(file.type)) {
        toast.error('Only PNG, JPG, and PDF files are allowed');
        return;
      }

      setUploading((prev) => ({ ...prev, [category]: true }));

      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('category', category);

        // TODO: Replace with actual API call
        // const response = await apiService.uploadFile('/customer/upload-document', formData);
        // if (response.status === 'SUCCESS' && response.data) {
        //   setDocuments((prev) => ({
        //     ...prev,
        //     [category]: {
        //       id: response.data.id,
        //       name: file.name,
        //       file,
        //       category,
        //       url: response.data.url,
        //     },
        //   });
        //   toast.success('Document uploaded successfully');
        // }

        // Simulate upload
        await new Promise((resolve) => setTimeout(resolve, 1000));
        setDocuments((prev) => ({
          ...prev,
          [category]: {
            id: `doc-${Date.now()}`,
            name: file.name,
            file,
            category,
          },
        }));
        toast.success('Document uploaded successfully');
      } catch (error: any) {
        toast.error(error.message || 'Failed to upload document');
      } finally {
        setUploading((prev) => ({ ...prev, [category]: false }));
      }
    },
    []
  );

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);

      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        const category = documentCategories[activeDocumentTab].id;
        handleFileUpload(category, e.dataTransfer.files[0]);
      }
    },
    [activeDocumentTab, handleFileUpload]
  );

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const category = documentCategories[activeDocumentTab].id;
      handleFileUpload(category, e.target.files[0]);
    }
  };

  const handleRemoveDocument = (category: string) => {
    setDocuments((prev) => {
      const updated = { ...prev };
      delete updated[category];
      return updated;
    });
  };

  const onSubmit = async (data: ApplicationFormData) => {
    console.log('Form submitted with data:', data);
    console.log('Form errors:', errors);
    
    // Check for blocking existing application
    const customerEmail = data.email.toLowerCase();
    const customerApps = JSON.parse(localStorage.getItem('customer-applications') || '[]');
    const adminApps = JSON.parse(localStorage.getItem('applications') || '[]');
    const allApplications: Application[] = [...customerApps, ...adminApps];

    const customerApplications = allApplications.filter(
      (app) => app.customerEmail.toLowerCase() === customerEmail
    );

    // Note: 'submission_cancelled' is NOT a blocking status - users can create new applications after cancelling
    const blockingStatuses: ApplicationStatus[] = [
      'draft',
      'under_review',
      'contract_signing_required',
      'resubmission_required',
      'contracts_submitted',
      'contract_under_review',
      'down_payment_required',
      'down_payment_submitted',
      'completed',
    ];

    const blockingApplication = customerApplications.find(
      (app) => !['active', 'rejected'].includes(app.status) && blockingStatuses.includes(app.status)
    );

    if (blockingApplication) {
      toast.error(
        `You already have an application with status "${blockingApplication.status.replace(/_/g, ' ')}". ` +
        `Please wait until your current application is approved (active) or rejected before applying for a new one.`
      );
      navigate(`/customer/my-applications/${blockingApplication.id}`);
      return;
    }
    
    if (!vehicle) {
      toast.error('Vehicle information is missing');
      return;
    }

    if (!downPayment || !termMonths || !salary || !employmentType) {
      toast.error('Please complete all installment details');
      navigate(`/customer/vehicles/${vehicleId}`);
      return;
    }

    try {
      setSubmitting(true);
      console.log('Starting application submission...');
      
      // TODO: Replace with actual API call
      // const applicationData = {
      //   vehicleId: vehicle.id,
      //   vehicle: vehicle,
      //   downPayment,
      //   loanAmount,
      //   termMonths,
      //   monthlyPayment,
      //   customerInfo: {
      //     firstName: data.firstName,
      //     lastName: data.lastName,
      //     email: data.email,
      //     phone: data.phone,
      //     nationalId: data.nationalId,
      //     nationality: data.nationality,
      //     gender: data.gender,
      //     salary,
      //     employmentType,
      //     durationOfResidence,
      //     monthlyLiabilities,
      //     password: data.password, // Only if creating new account
      //   },
      //   options: {
      //     hasPremiumMembership,
      //     hasInsurance,
      //   },
      //   documents: Object.values(documents).map((doc) => ({
      //     category: doc.category,
      //     name: doc.name,
      //     url: doc.url,
      //   })),
      //   authorizeCreditCheck: data.authorizeCreditCheck,
      //   acceptTerms: data.acceptTerms,
      // };
      // const response = await apiService.post('/customer/applications', applicationData);
      // if (response.status === 'SUCCESS') {
      //   toast.success('Application submitted successfully!');
      //   navigate('/customer/my-applications');
      // }

      // Load offers from admin localStorage, fallback to default
      let selectedOffer: Offer | null = null;
      
      try {
        // Try to get offers from admin's localStorage
        const storedOffers = JSON.parse(localStorage.getItem('offers') || '[]');
        const activeOffers = storedOffers.filter((o: Offer) => o.status === 'active');
        
        if (activeOffers.length > 0) {
          // Use default offer if exists, otherwise use first active offer
          selectedOffer = activeOffers.find((o: Offer) => o.isDefault) || activeOffers[0];
        }
      } catch (error) {
        console.error('Error loading offers:', error);
      }
      
      // Fallback to default offer if no offers found
      const defaultOffer: Offer = selectedOffer || {
        id: 'OFFER001',
        name: 'Standard Offer',
        annualRentRate: 12.0,
        annualRentRateFunder: 4.5,
        annualInsuranceRate: 2.5,
        annualInsuranceRateProvider: 2.0,
        isDefault: true,
        status: 'active',
        isAdmin: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Calculate tenure in years from months
      const tenureYears = Math.ceil(termMonths / 12);
      
      // Generate payment schedule
      const schedule = [];
      const startDate = moment().startOf('month').add(1, 'month'); // Start next month
      const annualRentRate = defaultOffer.annualRentRate / 100;
      const principalPaymentPerMonth = loanAmount / termMonths;
      const rentPerPeriodRate = annualRentRate / 12;
      
      for (let i = 0; i < termMonths; i++) {
        const dueDate = moment(startDate).add(i, 'months');
        const customerOwnership = downPayment + (principalPaymentPerMonth * i);
        const bloxOwnership = vehicle.price - customerOwnership;
        const monthlyRentForThisMonth = bloxOwnership * rentPerPeriodRate;
        const paymentAmount = principalPaymentPerMonth + monthlyRentForThisMonth;
        
        const isPast = dueDate.isBefore(moment().startOf('day'), 'month');
        const isCurrentMonth = dueDate.isSame(moment().startOf('day'), 'month');
        
        schedule.push({
          dueDate: dueDate.format('YYYY-MM-DD'),
          amount: paymentAmount,
          status: isPast ? 'paid' : (isCurrentMonth ? 'active' : 'upcoming'),
          paidDate: isPast ? dueDate.format('YYYY-MM-DD') : undefined,
        });
      }

      // Create application object
      const applicationData: Application = {
        id: `APP${Date.now()}`,
        customerName: `${data.firstName} ${data.lastName}`,
        customerEmail: data.email,
        customerPhone: data.phone,
        vehicleId: vehicle.id,
        vehicle: vehicle,
        offerId: defaultOffer.id,
        offer: defaultOffer,
        status: 'draft',
        loanAmount: loanAmount || (vehicle.price - downPayment),
        downPayment: downPayment,
        installmentPlan: {
          tenure: `${tenureYears} Years`,
          interval: 'Monthly',
          monthlyAmount: monthlyPayment || 0,
          totalAmount: vehicle.price + totalRent,
          downPayment: downPayment,
          schedule: schedule,
        },
        documents: Object.values(documents).map((doc) => ({
          id: `DOC${Date.now()}-${doc.category}`,
          name: doc.name || `${doc.category} document`,
          type: doc.type || 'application/pdf',
          category: doc.category,
          url: doc.url || '',
          uploadedAt: new Date().toISOString(),
        })),
        bloxMembership: hasBloxMembership ? {
          isActive: true,
          membershipType: membershipType,
          purchasedDate: new Date().toISOString(),
          cost: membershipType === 'yearly' ? 500 : 50,
          ...(membershipType === 'monthly' && {
            nextBillingDate: moment().add(1, 'month').toISOString(),
          }),
          ...(membershipType === 'yearly' && {
            renewalDate: moment().add(1, 'year').toISOString(),
          }),
        } : undefined,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Store in localStorage - save to both customer and admin storage so admin can see it
      const customerApplications = JSON.parse(localStorage.getItem('customer-applications') || '[]');
      customerApplications.push(applicationData);
      localStorage.setItem('customer-applications', JSON.stringify(customerApplications));

      // Also save to admin's applications storage so admin can see it
      const adminApplications = JSON.parse(localStorage.getItem('applications') || '[]');
      // Check if application already exists (by id) to avoid duplicates
      const existingIndex = adminApplications.findIndex((app: Application) => app.id === applicationData.id);
      if (existingIndex !== -1) {
        adminApplications[existingIndex] = applicationData;
      } else {
        adminApplications.push(applicationData);
      }
      localStorage.setItem('applications', JSON.stringify(adminApplications));

      console.log('Application saved successfully:', applicationData);
      toast.success('Application submitted successfully!');
      navigate('/customer/my-applications');
    } catch (error: any) {
      console.error('Error submitting application:', error);
      toast.error(error.message || 'Failed to submit application');
    } finally {
      setSubmitting(false);
    }
  };

  // Debug function to check form state
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Form submit event triggered');
    console.log('Form values:', watch());
    console.log('Form errors:', errors);
    console.log('Authorize credit check:', authorizeCreditCheck);
    console.log('Accept terms:', acceptTerms);
    handleSubmit(onSubmit)(e);
  };

  if (loading || checkingApplications) {
    return (
      <Box className="create-application-page">
        <Loading />
      </Box>
    );
  }

  if (!vehicle) {
    return (
      <Box className="create-application-page">
        <EmptyState title="Vehicle not found" message="The vehicle you're trying to apply for doesn't exist." />
        <Button variant="secondary" onClick={() => navigate('/customer/vehicles')} sx={{ mt: 2 }}>
          Back to Vehicles
        </Button>
      </Box>
    );
  }

  // Show blocking message if existing application found
  if (existingApplication) {
    const statusLabels: Record<string, string> = {
      draft: 'Draft',
      under_review: 'Under Review',
      contract_signing_required: 'Contract Signing Required',
      resubmission_required: 'Resubmission Required',
      contracts_submitted: 'Contracts Submitted',
      contract_under_review: 'Contract Under Review',
      down_payment_required: 'Down Payment Required',
      down_payment_submitted: 'Down Payment Submitted',
      submission_cancelled: 'Cancelled',
      completed: 'Completed',
    };

    return (
      <Box className="create-application-page">
        <Button
          variant="secondary"
          startIcon={<ArrowBack />}
          onClick={() => navigate('/customer/vehicles')}
          className="back-button"
        >
          Back to Vehicles
        </Button>

        <Box sx={{ maxWidth: 800, margin: '0 auto', mt: 3 }}>
          <Alert severity="warning" sx={{ mb: 3 }}>
            <Typography variant="h6" sx={{ mb: 1, fontWeight: 600 }}>
              Cannot Create New Application
            </Typography>
            <Typography variant="body2" sx={{ mb: 2 }}>
              You already have an application with status: <strong>{statusLabels[existingApplication.status] || existingApplication.status}</strong>
            </Typography>
            <Typography variant="body2" sx={{ mb: 2 }}>
              Please wait until your current application is <strong>approved (active)</strong> or <strong>rejected</strong> before applying for a new one.
            </Typography>
            <Button
              variant="contained"
              onClick={() => navigate(`/customer/my-applications/${existingApplication.id}`)}
              sx={{ mt: 2 }}
            >
              View Current Application
            </Button>
          </Alert>
        </Box>
      </Box>
    );
  }

  const currentDocumentCategory = documentCategories[activeDocumentTab];
  const currentDocument = documents[currentDocumentCategory.id];

  return (
    <Box className="create-application-page">
      <Button
        variant="secondary"
        startIcon={<ArrowBack />}
        onClick={() => navigate(`/customer/vehicles/${vehicleId}`)}
        className="back-button"
      >
        Go Back
      </Button>

      <Box component="form" onSubmit={handleFormSubmit} className="application-form">
        {/* Personal Details Section */}
        <Card className="form-section">
          <CardContent>
            <Typography variant="h5" className="section-title">
              Personal Details
            </Typography>
            <Typography variant="body2" color="text.secondary" className="section-subtitle">
              Please enter your details to submit your application
            </Typography>
            <Divider sx={{ my: 3 }} />

            <Box className="form-grid">
              <Box className="form-field">
                <Input
                  label="First Name"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Person />
                      </InputAdornment>
                    ),
                  }}
                  {...register('firstName')}
                  error={!!errors.firstName}
                  helperText={errors.firstName?.message}
                />
              </Box>
              <Box className="form-field">
                <Input
                  label="Last Name"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Person />
                      </InputAdornment>
                    ),
                  }}
                  {...register('lastName')}
                  error={!!errors.lastName}
                  helperText={errors.lastName?.message}
                />
              </Box>
              <Box className="form-field">
                <Input
                  label="Enter Email"
                  type="email"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Email />
                      </InputAdornment>
                    ),
                  }}
                  {...register('email')}
                  error={!!errors.email}
                  helperText={errors.email?.message}
                />
              </Box>
              <Box className="form-field">
                <Input
                  label="Enter National ID"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <CreditCard />
                      </InputAdornment>
                    ),
                  }}
                  {...register('nationalId')}
                  error={!!errors.nationalId}
                  helperText={errors.nationalId?.message}
                />
              </Box>
              <Box className="form-field phone-field">
                  <Box className="phone-input-wrapper">
                    <Select
                      value="+974"
                      options={[{ value: '+974', label: '+974' }]}
                      className="country-code-select"
                      onChange={() => {}} // Read-only
                      disabled
                    />
                  <Input
                    label="Phone Number"
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Phone />
                        </InputAdornment>
                      ),
                    }}
                    {...register('phone')}
                    error={!!errors.phone}
                    helperText={errors.phone?.message}
                    className="phone-input"
                  />
                </Box>
              </Box>
              <Box className="form-field">
                <Controller
                  name="nationality"
                  control={control}
                  render={({ field }) => (
                    <Select
                      label="Nationality"
                      {...field}
                      options={nationalityOptions}
                      error={!!errors.nationality}
                      helperText={errors.nationality?.message}
                    />
                  )}
                />
              </Box>
              <Box className="form-field">
                <Controller
                  name="gender"
                  control={control}
                  render={({ field }) => (
                    <Select
                      label="Gender"
                      {...field}
                      options={genderOptions}
                      error={!!errors.gender}
                      helperText={errors.gender?.message}
                    />
                  )}
                />
              </Box>
            </Box>
          </CardContent>
        </Card>

        {/* Set Password Section */}
        {!isAuthenticated && (
          <Card className="form-section">
            <CardContent>
              <Typography variant="h5" className="section-title">
                Set Password
              </Typography>
              <Typography variant="body2" color="text.secondary" className="section-subtitle">
                Create a password for your user, in order to come back and review the progress of your applications in
                the future, or apply for another lease.
              </Typography>
              <Divider sx={{ my: 3 }} />

              <Box className="form-grid">
                <Box className="form-field">
                  <Input
                    label="Password"
                    type={showPassword ? 'text' : 'password'}
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton onClick={() => setShowPassword(!showPassword)} edge="end">
                            {showPassword ? <VisibilityOff /> : <Visibility />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                    {...register('password')}
                    error={!!errors.password}
                    helperText={errors.password?.message}
                  />
                </Box>
                <Box className="form-field">
                  <Input
                    label="Enter Confirm Password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton onClick={() => setShowConfirmPassword(!showConfirmPassword)} edge="end">
                            {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                    {...register('confirmPassword')}
                    error={!!errors.confirmPassword}
                    helperText={errors.confirmPassword?.message}
                  />
                </Box>
              </Box>
            </CardContent>
          </Card>
        )}

        {/* Upload Documents Section */}
        <Card className="form-section">
          <CardContent>
            <Typography variant="h5" className="section-title">
              Upload Documents
            </Typography>
            <Typography variant="body2" color="text.secondary" className="section-subtitle">
              Blox requires the following documents to process your application. (Optional for submission)
            </Typography>
            <Divider sx={{ my: 3 }} />

            <Tabs
              value={activeDocumentTab}
              onChange={(_, newValue) => setActiveDocumentTab(newValue)}
              className="document-tabs"
            >
              {documentCategories.map((category) => (
                <Tab key={category.id} label={category.label} />
              ))}
            </Tabs>

            <Box className="document-upload-area">
              {currentDocument ? (
                <Box className="document-preview">
                  <Box className="document-info">
                    <Typography variant="body1" className="document-name">
                      {currentDocument.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {currentDocument.file.size > 1024 * 1024
                        ? `${(currentDocument.file.size / (1024 * 1024)).toFixed(2)} MB`
                        : `${(currentDocument.file.size / 1024).toFixed(2)} KB`}
                    </Typography>
                  </Box>
                  <IconButton onClick={() => handleRemoveDocument(currentDocumentCategory.id)} color="error">
                    <Delete />
                  </IconButton>
                </Box>
              ) : (
                <Box
                  className={`drag-drop-area ${dragActive ? 'drag-active' : ''} ${uploading[currentDocumentCategory.id] ? 'uploading' : ''}`}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                >
                  <input
                    type="file"
                    id="file-upload"
                    style={{ display: 'none' }}
                    onChange={handleFileInput}
                    accept="image/png,image/jpeg,image/jpg,application/pdf"
                    disabled={uploading[currentDocumentCategory.id]}
                  />
                  <label htmlFor="file-upload" className="upload-label">
                    <CloudUpload className="upload-icon" />
                    <Typography variant="body1" className="upload-text">
                      Drag and drop file here or <span className="browse-link">Browse</span>
                    </Typography>
                    <Typography variant="caption" color="text.secondary" className="upload-hint">
                      Maximum size: 5MB
                    </Typography>
                    <Typography variant="caption" color="text.secondary" className="upload-hint">
                      Supported format: PNG, JPG, PDF
                    </Typography>
                  </label>
                </Box>
              )}
            </Box>
          </CardContent>
        </Card>

        {/* Authorization & Terms */}
        <Box className="authorization-section">
          <FormControlLabel
            control={<Checkbox {...register('authorizeCreditCheck')} checked={authorizeCreditCheck} />}
            label="Authorize Blox to check the credit bureau report"
            className="checkbox-label"
          />
          <FormControlLabel
            control={<Checkbox {...register('acceptTerms')} checked={acceptTerms} />}
            label={
              <span>
                Accept the{' '}
                <Link href="#" onClick={(e) => e.preventDefault()} className="terms-link">
                  terms & conditions
                </Link>
              </span>
            }
            className="checkbox-label"
          />
          {(errors.authorizeCreditCheck || errors.acceptTerms) && (
            <Typography variant="caption" color="error" sx={{ mt: 1, display: 'block' }}>
              {errors.authorizeCreditCheck?.message || errors.acceptTerms?.message}
            </Typography>
          )}
        </Box>

        {/* Submit Button */}
        <Box className="form-actions">
          <Button
            type="submit"
            variant="primary"
            disabled={submitting || !authorizeCreditCheck || !acceptTerms}
            className="submit-button"
            loading={submitting}
          >
            Submit
          </Button>
        </Box>
      </Box>
    </Box>
  );
};

