import { apiService } from '@shared/services/api.service';
import type { LoginCredentials, AuthResponse, User } from '@shared/models/user.model';
import type { ApiResponse } from '@shared/models/api.model';

export interface SignUpData {
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  qid: string;
  gender: 'Male' | 'Female';
  password: string;
  confirm_password: string;
  nationality: string;
}

class CustomerAuthService {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      const response = await apiService.post<AuthResponse>('/customer/onboarding/login', credentials);
      
      if (response.status === 'SUCCESS' && response.data) {
        if (credentials.rememberMe) {
          localStorage.setItem('customer_token', response.data.token);
          localStorage.setItem('customer_user', JSON.stringify(response.data.user));
        } else {
          sessionStorage.setItem('customer_token', response.data.token);
          sessionStorage.setItem('customer_user', JSON.stringify(response.data.user));
        }
        
        return response.data;
      }
      
      throw new Error(response.message || 'Login failed');
    } catch (error: any) {
      // No dummy login fallback - throw error
      throw error;
      
      throw error;
    }
  }

  async signup(data: SignUpData): Promise<void> {
    const response = await apiService.post('/customer/onboarding/signup', data);
    
    if (response.status !== 'SUCCESS') {
      throw new Error(response.message || 'Registration failed');
    }
  }

  async logout(): Promise<void> {
    try {
      await apiService.post('/customer/auth/logout');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem('customer_token');
      localStorage.removeItem('customer_user');
      sessionStorage.removeItem('customer_token');
      sessionStorage.removeItem('customer_user');
    }
  }

  async forgotPassword(email: string): Promise<void> {
    const response = await apiService.post('/customer/onboarding/request-reset-password', { email });
    
    if (response.status !== 'SUCCESS') {
      throw new Error(response.message || 'Failed to send reset email');
    }
  }

  async validateResetToken(token: string): Promise<boolean> {
    try {
      const response = await apiService.get(`/customer/onboarding/validate-reset-token?token=${token}`);
      return response.status === 'SUCCESS';
    } catch {
      return false;
    }
  }

  async resetPassword(token: string, password: string, confirmPassword: string): Promise<void> {
    const response = await apiService.post('/customer/onboarding/reset-password', { 
      token, 
      password, 
      confirm_password: confirmPassword 
    });
    
    if (response.status !== 'SUCCESS') {
      throw new Error(response.message || 'Failed to reset password');
    }
  }

  getToken(): string | null {
    return localStorage.getItem('customer_token') || sessionStorage.getItem('customer_token');
  }

  getUser(): User | null {
    const userStr = localStorage.getItem('customer_user') || sessionStorage.getItem('customer_user');
    if (userStr) {
      try {
        return JSON.parse(userStr);
      } catch {
        return null;
      }
    }
    return null;
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }
}

export const customerAuthService = new CustomerAuthService();

