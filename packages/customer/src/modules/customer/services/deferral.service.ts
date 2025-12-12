import type { PaymentDeferral } from '@shared/models/application.model';
import moment from 'moment';

const DEFERRAL_STORAGE_KEY = 'customer-payment-deferrals';

class DeferralService {
  /**
   * Get all deferrals for the current customer
   */
  getDeferrals(): PaymentDeferral[] {
    try {
      const deferrals = localStorage.getItem(DEFERRAL_STORAGE_KEY);
      return deferrals ? JSON.parse(deferrals) : [];
    } catch (error) {
      console.error('Failed to load deferrals:', error);
      return [];
    }
  }

  /**
   * Get deferrals for a specific year
   */
  getDeferralsForYear(year: number): PaymentDeferral[] {
    const allDeferrals = this.getDeferrals();
    return allDeferrals.filter((d) => d.year === year);
  }

  /**
   * Get deferral status for current year
   */
  getDeferralStatus(): {
    remainingDeferrals: number;
    deferralsUsed: number;
    year: number;
  } {
    const currentYear = new Date().getFullYear();
    const deferralsThisYear = this.getDeferralsForYear(currentYear);
    
    return {
      remainingDeferrals: Math.max(0, 3 - deferralsThisYear.length),
      deferralsUsed: deferralsThisYear.length,
      year: currentYear,
    };
  }

  /**
   * Add a new deferral
   */
  addDeferral(deferral: PaymentDeferral): void {
    const deferrals = this.getDeferrals();
    deferrals.push(deferral);
    localStorage.setItem(DEFERRAL_STORAGE_KEY, JSON.stringify(deferrals));
  }

  /**
   * Check if a payment can be deferred
   */
  canDeferPayment(): boolean {
    const status = this.getDeferralStatus();
    return status.remainingDeferrals > 0;
  }

  /**
   * Update payment schedule after deferral
   * This shifts the payment and all subsequent payments by one month
   */
  updatePaymentScheduleAfterDeferral(
    applicationId: string,
    paymentDueDate: string
  ): { updated: boolean; newSchedule: any[] } {
    try {
      // Load applications from localStorage
      const customerApps = JSON.parse(localStorage.getItem('customer-applications') || '[]');
      const adminApps = JSON.parse(localStorage.getItem('applications') || '[]');
      
      // Find the application
      const allApps = [...customerApps, ...adminApps];
      const appIndex = allApps.findIndex((app: any) => app.id === applicationId);
      
      if (appIndex === -1 || !allApps[appIndex].installmentPlan?.schedule) {
        return { updated: false, newSchedule: [] };
      }

      const application = allApps[appIndex];
      const schedule = [...application.installmentPlan.schedule];
      const paymentIndex = schedule.findIndex(
        (p: any) => p.dueDate === paymentDueDate && p.status !== 'paid'
      );

      if (paymentIndex === -1) {
        return { updated: false, newSchedule: schedule };
      }

      // Shift the deferred payment and all subsequent payments by one month
      const newSchedule = schedule.map((payment: any, index: number) => {
        if (index === paymentIndex) {
          // Mark as deferred and move to next month
          const newDueDate = moment(payment.dueDate).add(1, 'month').format('YYYY-MM-DD');
          return {
            ...payment,
            dueDate: newDueDate,
            isDeferred: true,
            originalDueDate: payment.dueDate,
          };
        } else if (index > paymentIndex && payment.status !== 'paid') {
          // Shift all subsequent unpaid payments by one month
          const newDueDate = moment(payment.dueDate).add(1, 'month').format('YYYY-MM-DD');
          return {
            ...payment,
            dueDate: newDueDate,
          };
        }
        return payment;
      });

      // Update the application
      application.installmentPlan.schedule = newSchedule;
      application.updatedAt = new Date().toISOString();

      // Save back to localStorage
      if (appIndex < customerApps.length) {
        customerApps[appIndex] = application;
        localStorage.setItem('customer-applications', JSON.stringify(customerApps));
      } else {
        const adminIndex = appIndex - customerApps.length;
        adminApps[adminIndex] = application;
        localStorage.setItem('applications', JSON.stringify(adminApps));
      }

      return { updated: true, newSchedule };
    } catch (error) {
      console.error('Failed to update payment schedule:', error);
      return { updated: false, newSchedule: [] };
    }
  }
}

export const deferralService = new DeferralService();

