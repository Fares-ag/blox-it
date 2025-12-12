import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Paper,
  Button,
  Alert,
  Divider,
  Grid,
  Step,
  StepLabel,
  Stepper,
  Card,
  CardContent,
} from '@mui/material';
import {
  ArrowBack,
  FileDownload,
  CheckCircle,
  Description,
  Print,
  Upload,
  CloudUpload,
} from '@mui/icons-material';
import { Loading } from '@shared/components';
import { toast } from 'react-toastify';
import { ContractPdfService } from '@shared/services';
import type { Application } from '@shared/models/application.model';
import './ContractSigningPage.scss';

const steps = ['Download Contract', 'Print & Sign', 'Upload Signed Contract'];

export const ContractSigningPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [application, setApplication] = useState<Application | null>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadApplication();
  }, [id]);

  const loadApplication = async () => {
    try {
      setLoading(true);
      // Load from localStorage (check both customer and admin storage)
      const customerApps = JSON.parse(localStorage.getItem('customer-applications') || '[]');
      const adminApps = JSON.parse(localStorage.getItem('applications') || '[]');
      const app = customerApps.find((a: Application) => a.id === id) 
        || adminApps.find((a: Application) => a.id === id);
      
      if (app) {
        setApplication(app);
      } else {
        toast.error('Application not found');
        navigate('/customer/my-applications');
      }
    } catch (error: any) {
      toast.error('Failed to load application');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadContract = async () => {
    if (!application || !application.contractGenerated || !application.contractData) {
      toast.error('Contract not yet generated for this application');
      return;
    }

    try {
      await ContractPdfService.generateAndSave(
        {
          application: application,
          contractFormData: application.contractData,
        },
        `Contract-${application.id}-${new Date().toISOString().split('T')[0]}.pdf`
      );
      toast.success('Contract downloaded successfully! Please print and sign it.');
      setActiveStep(1); // Move to next step
    } catch (error: any) {
      console.error('Error generating contract PDF:', error);
      toast.error(error.message || 'Failed to generate contract PDF');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        toast.error('Please upload a PDF file');
        return;
      }
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        toast.error('File size must be less than 10MB');
        return;
      }
      setUploadedFile(file);
      setActiveStep(2);
    }
  };

  const handleSubmitSignedContract = async () => {
    if (!uploadedFile || !application || !id) {
      toast.error('Please upload the signed contract');
      return;
    }

    try {
      setUploading(true);
      
      // Convert file to base64 for storage (in a real app, this would be uploaded to a server)
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64File = reader.result as string;
        
        // Update application in localStorage
        const customerApps = JSON.parse(localStorage.getItem('customer-applications') || '[]');
        const adminApps = JSON.parse(localStorage.getItem('applications') || '[]');
        
        const updateApp = (apps: any[]) => {
          const index = apps.findIndex((app: any) => app.id === id);
          if (index !== -1) {
            apps[index] = {
              ...apps[index],
              contractSigned: true,
              signedContractFile: base64File,
              signedContractFileName: uploadedFile.name,
              signedContractUploadedAt: new Date().toISOString(),
              status: 'contracts_submitted',
              updatedAt: new Date().toISOString(),
            };
          }
          return apps;
        };

        const updatedCustomerApps = updateApp(customerApps);
        const updatedAdminApps = updateApp(adminApps);
        
        localStorage.setItem('customer-applications', JSON.stringify(updatedCustomerApps));
        localStorage.setItem('applications', JSON.stringify(updatedAdminApps));

        toast.success('Signed contract uploaded successfully! Your application is now submitted for admin review.');
        navigate(`/customer/my-applications/${id}`);
      };
      
      reader.readAsDataURL(uploadedFile);
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload signed contract');
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return <Loading fullScreen />;
  }

  if (!application) {
    return null;
  }

  return (
    <Box className="contract-signing-page">
      <Button
        variant="text"
        startIcon={<ArrowBack />}
        onClick={() => navigate(`/customer/my-applications/${id}`)}
        className="back-button"
      >
        Back to Application
      </Button>

      <Typography variant="h4" className="page-title">
        Contract Signing
      </Typography>

      <Alert severity="info" sx={{ mb: 3 }}>
        Please follow the steps below to download, sign, and upload your contract. Once uploaded, your application will be submitted for admin review.
      </Alert>

      {/* Stepper */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Stepper activeStep={activeStep} alternativeLabel>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>
      </Paper>

      <Grid container spacing={3}>
        {/* Step 1: Download Contract */}
        {activeStep === 0 && (
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <Description sx={{ fontSize: 64, color: '#00CFA2', mb: 2 }} />
                  <Typography variant="h5" gutterBottom>
                    Step 1: Download Your Contract
                  </Typography>
                  <Typography variant="body1" color="text.secondary" sx={{ mb: 4, maxWidth: 600, mx: 'auto' }}>
                    Download the contract PDF to review and sign. Make sure to read all terms and conditions carefully.
                  </Typography>
                  <Button
                    variant="contained"
                    size="large"
                    startIcon={<FileDownload />}
                    onClick={handleDownloadContract}
                    sx={{
                      backgroundColor: '#00CFA2',
                      color: '#FFFFFF',
                      fontWeight: 600,
                      textTransform: 'none',
                      px: 4,
                      py: 1.5,
                      '&:hover': {
                        backgroundColor: '#00B892',
                      },
                    }}
                  >
                    Download Contract PDF
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        )}

        {/* Step 2: Print & Sign */}
        {activeStep === 1 && (
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <Print sx={{ fontSize: 64, color: '#00CFA2', mb: 2 }} />
                  <Typography variant="h5" gutterBottom>
                    Step 2: Print & Sign Your Contract
                  </Typography>
                  <Typography variant="body1" color="text.secondary" sx={{ mb: 4, maxWidth: 600, mx: 'auto' }}>
                    Print the downloaded contract, sign it physically, and then proceed to upload the signed copy.
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
                    <Button
                      variant="outlined"
                      size="large"
                      startIcon={<Print />}
                      onClick={handlePrint}
                      sx={{
                        borderColor: '#00CFA2',
                        color: '#00CFA2',
                        fontWeight: 600,
                        textTransform: 'none',
                        px: 4,
                        py: 1.5,
                        '&:hover': {
                          borderColor: '#00B892',
                          backgroundColor: 'rgba(0, 207, 162, 0.1)',
                        },
                      }}
                    >
                      Print Contract
                    </Button>
                    <Button
                      variant="contained"
                      size="large"
                      startIcon={<Upload />}
                      onClick={() => setActiveStep(2)}
                      sx={{
                        backgroundColor: '#00CFA2',
                        color: '#FFFFFF',
                        fontWeight: 600,
                        textTransform: 'none',
                        px: 4,
                        py: 1.5,
                        '&:hover': {
                          backgroundColor: '#00B892',
                        },
                      }}
                    >
                      I've Signed It - Upload Now
                    </Button>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        )}

        {/* Step 3: Upload Signed Contract */}
        {activeStep === 2 && (
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <CloudUpload sx={{ fontSize: 64, color: '#00CFA2', mb: 2 }} />
                  <Typography variant="h5" gutterBottom>
                    Step 3: Upload Signed Contract
                  </Typography>
                  <Typography variant="body1" color="text.secondary" sx={{ mb: 4, maxWidth: 600, mx: 'auto' }}>
                    Upload the signed contract PDF. Make sure the file is clear and all signatures are visible.
                  </Typography>
                  
                  <Box sx={{ maxWidth: 500, mx: 'auto' }}>
                    <input
                      accept="application/pdf"
                      style={{ display: 'none' }}
                      id="contract-upload"
                      type="file"
                      onChange={handleFileUpload}
                    />
                    <label htmlFor="contract-upload">
                      <Button
                        variant="outlined"
                        component="span"
                        size="large"
                        startIcon={<CloudUpload />}
                        sx={{
                          borderColor: '#00CFA2',
                          color: '#00CFA2',
                          fontWeight: 600,
                          textTransform: 'none',
                          px: 4,
                          py: 1.5,
                          width: '100%',
                          mb: 2,
                          '&:hover': {
                            borderColor: '#00B892',
                            backgroundColor: 'rgba(0, 207, 162, 0.1)',
                          },
                        }}
                      >
                        {uploadedFile ? uploadedFile.name : 'Choose Signed Contract PDF'}
                      </Button>
                    </label>

                    {uploadedFile && (
                      <Box sx={{ mt: 3 }}>
                        <Alert severity="success" sx={{ mb: 2 }}>
                          File selected: {uploadedFile.name}
                        </Alert>
                        <Button
                          variant="contained"
                          size="large"
                          startIcon={uploading ? undefined : <CheckCircle />}
                          onClick={handleSubmitSignedContract}
                          disabled={uploading}
                          sx={{
                            backgroundColor: '#00CFA2',
                            color: '#FFFFFF',
                            fontWeight: 600,
                            textTransform: 'none',
                            px: 4,
                            py: 1.5,
                            width: '100%',
                            '&:hover': {
                              backgroundColor: '#00B892',
                            },
                            '&:disabled': {
                              backgroundColor: '#00CFA2',
                              opacity: 0.7,
                            },
                          }}
                        >
                          {uploading ? 'Uploading...' : 'Submit Signed Contract'}
                        </Button>
                      </Box>
                    )}
                  </Box>

                  <Alert severity="info" sx={{ mt: 4, maxWidth: 600, mx: 'auto' }}>
                    <Typography variant="body2">
                      <strong>Requirements:</strong> PDF format only, maximum file size 10MB. 
                      Make sure all pages are included and signatures are clearly visible.
                    </Typography>
                  </Alert>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        )}
      </Grid>
    </Box>
  );
};

