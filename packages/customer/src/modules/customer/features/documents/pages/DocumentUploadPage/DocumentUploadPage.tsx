import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Paper,
  Button,
  Grid,
  Card,
  CardContent,
  IconButton,
  Alert,
} from '@mui/material';
import {
  ArrowBack,
  CloudUpload,
  Delete,
  Description,
  Image as ImageIcon,
  PictureAsPdf,
} from '@mui/icons-material';
// TODO: Install react-dropzone: npm install react-dropzone
// import { useDropzone } from 'react-dropzone';
import { Button as CustomButton } from '@shared/components';
import { toast } from 'react-toastify';
import './DocumentUploadPage.scss';

interface UploadedFile {
  id: string;
  file: File;
  preview: string;
  category: string;
  name: string;
}

const DOCUMENT_CATEGORIES = [
  { value: 'identity', label: 'Identity Documents' },
  { value: 'employment', label: 'Employment Documents' },
  { value: 'financial', label: 'Financial Documents' },
  { value: 'other', label: 'Other Documents' },
];

export const DocumentUploadPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [uploading, setUploading] = useState(false);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      const uploadFile: UploadedFile = {
        id: `file-${Date.now()}-${Math.random()}`,
        file,
        preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : '',
        category: 'other',
        name: file.name,
      };
      setUploadedFiles((prev) => [...prev, uploadFile]);
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    files.forEach((file) => {
      const uploadFile: UploadedFile = {
        id: `file-${Date.now()}-${Math.random()}`,
        file,
        preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : '',
        category: 'other',
        name: file.name,
      };
      setUploadedFiles((prev) => [...prev, uploadFile]);
    });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const removeFile = (fileId: string) => {
    setUploadedFiles((prev) => {
      const file = prev.find((f) => f.id === fileId);
      if (file?.preview) {
        URL.revokeObjectURL(file.preview);
      }
      return prev.filter((f) => f.id !== fileId);
    });
  };

  const updateFileCategory = (fileId: string, category: string) => {
    setUploadedFiles((prev) =>
      prev.map((f) => (f.id === fileId ? { ...f, category } : f))
    );
  };

  const handleUpload = async () => {
    if (uploadedFiles.length === 0) {
      toast.error('Please select files to upload');
      return;
    }

    try {
      setUploading(true);

      // TODO: Replace with actual API call
      // const formData = new FormData();
      // uploadedFiles.forEach((uploadFile) => {
      //   formData.append('files', uploadFile.file);
      //   formData.append('categories', uploadFile.category);
      // });
      // const response = await apiService.post(`/customer/applications/${id}/documents`, formData, {
      //   headers: { 'Content-Type': 'multipart/form-data' },
      // });

      // Simulate upload
      await new Promise((resolve) => setTimeout(resolve, 2000));

      toast.success('Documents uploaded successfully!');
      navigate(`/customer/my-applications/${id}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload documents');
    } finally {
      setUploading(false);
    }
  };

  const getFileIcon = (file: File) => {
    if (file.type.startsWith('image/')) {
      return <ImageIcon />;
    }
    if (file.type === 'application/pdf') {
      return <PictureAsPdf />;
    }
    return <Description />;
  };

  return (
    <Box className="document-upload-page">
      <Button
        variant="text"
        startIcon={<ArrowBack />}
        onClick={() => navigate(`/customer/my-applications/${id}`)}
        className="back-button"
      >
        Back to Application
      </Button>

      <Typography variant="h4" className="page-title">
        Upload Documents
      </Typography>

      <Paper className="upload-section">
        <Box
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          className="dropzone"
          onClick={() => document.getElementById('file-input')?.click()}
        >
          <input
            id="file-input"
            type="file"
            multiple
            accept="image/*,.pdf"
            onChange={handleFileSelect}
            style={{ display: 'none' }}
          />
          <CloudUpload sx={{ fontSize: 48, color: '#00cfa2', mb: 2 }} />
          <Typography variant="h6">
            {isDragActive ? 'Drop files here' : 'Drag & drop files here'}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            or click to select files
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block' }}>
            Supported formats: PDF, PNG, JPG (Max 5MB per file)
          </Typography>
        </Box>
      </Paper>

      {uploadedFiles.length > 0 && (
        <Box className="uploaded-files-section">
          <Typography variant="h6" className="section-title">
            Uploaded Files ({uploadedFiles.length})
          </Typography>
          <Grid container spacing={2}>
            {uploadedFiles.map((uploadFile) => (
              <Grid item xs={12} sm={6} md={4} key={uploadFile.id}>
                <Card className="file-card">
                  <CardContent>
                    <Box className="file-header">
                      <Box className="file-icon">{getFileIcon(uploadFile.file)}</Box>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => removeFile(uploadFile.id)}
                      >
                        <Delete />
                      </IconButton>
                    </Box>
                    <Typography variant="body2" className="file-name" noWrap title={uploadFile.name}>
                      {uploadFile.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {(uploadFile.file.size / 1024 / 1024).toFixed(2)} MB
                    </Typography>
                    {uploadFile.preview && (
                      <Box className="file-preview">
                        <img src={uploadFile.preview} alt="Preview" />
                      </Box>
                    )}
                    <Box sx={{ mt: 2 }}>
                      <select
                        className="category-select"
                        value={uploadFile.category}
                        onChange={(e) => updateFileCategory(uploadFile.id, e.target.value)}
                      >
                        {DOCUMENT_CATEGORIES.map((cat) => (
                          <option key={cat.value} value={cat.value}>
                            {cat.label}
                          </option>
                        ))}
                      </select>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>
      )}

      <Box className="action-buttons">
        <CustomButton
          variant="primary"
          onClick={handleUpload}
          loading={uploading}
          disabled={uploadedFiles.length === 0}
        >
          {uploading ? 'Uploading...' : `Upload ${uploadedFiles.length} File(s)`}
        </CustomButton>
        <Button variant="outlined" onClick={() => navigate(`/customer/my-applications/${id}`)}>
          Cancel
        </Button>
      </Box>
    </Box>
  );
};

