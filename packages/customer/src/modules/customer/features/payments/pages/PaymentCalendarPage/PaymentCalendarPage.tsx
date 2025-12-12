import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Paper,
  Card,
  CardContent,
  Button,
  IconButton,
} from '@mui/material';
import {
  ArrowBack,
  ChevronLeft,
  ChevronRight,
  CalendarToday,
} from '@mui/icons-material';
import { formatCurrency, formatDate } from '@shared/utils/formatters';
import { StatusBadge, Button as CustomButton } from '@shared/components';
import { DeferPaymentDialog } from '../../../membership/components/DeferPaymentDialog/DeferPaymentDialog';
import { membershipService } from '../../../../services/membership.service';
import { deferralService } from '../../../../services/deferral.service';
import { EventAvailable } from '@mui/icons-material';
import moment from 'moment';
import { toast } from 'react-toastify';
import type { Application } from '@shared/models/application.model';
import './PaymentCalendarPage.scss';

interface CalendarPayment {
  date: string;
  applicationId: string;
  applicationName: string;
  amount: number;
  status: 'paid' | 'upcoming' | 'overdue' | 'active';
  paymentId?: string;
  application?: Application;
}

export const PaymentCalendarPage: React.FC = () => {
  const navigate = useNavigate();
  const [currentDate, setCurrentDate] = useState(moment());
  const [payments, setPayments] = useState<CalendarPayment[]>([]);
  const [deferDialogOpen, setDeferDialogOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<CalendarPayment | null>(null);
  const [deferring, setDeferring] = useState(false);

  useEffect(() => {
    loadPayments();
  }, [currentDate]);

  // Reload when deferral dialog closes
  useEffect(() => {
    if (!deferDialogOpen) {
      loadPayments();
    }
  }, [deferDialogOpen]);

  const loadPayments = async () => {
    try {
      // Load applications from localStorage
      const customerApps = JSON.parse(localStorage.getItem('customer-applications') || '[]');
      const adminApps = JSON.parse(localStorage.getItem('applications') || '[]');
      
      const appMap = new Map<string, Application>();
      [...adminApps, ...customerApps].forEach((app: Application) => {
        appMap.set(app.id, app);
      });
      const allApplications = Array.from(appMap.values());
      
      // Filter to current user's applications
      const userEmail = JSON.parse(localStorage.getItem('customer_user') || '{}')?.email;
      const userApplications = userEmail 
        ? allApplications.filter((app) => app.customerEmail?.toLowerCase() === userEmail.toLowerCase())
        : allApplications;

      const calendarPayments: CalendarPayment[] = [];
      const startOfMonth = currentDate.clone().startOf('month');
      const endOfMonth = currentDate.clone().endOf('month');

      userApplications.forEach((app) => {
        if (app.installmentPlan?.schedule) {
          app.installmentPlan.schedule.forEach((payment, index) => {
            const paymentDate = moment(payment.dueDate);
            if (paymentDate.isSameOrAfter(startOfMonth) && paymentDate.isSameOrBefore(endOfMonth)) {
              calendarPayments.push({
                date: payment.dueDate,
                applicationId: app.id,
                applicationName: `Application ${app.id}`,
                amount: payment.amount,
                status: payment.status || 'upcoming',
                paymentId: `${app.id}-${index}`,
                application: app,
              });
            }
          });
        }
      });

      setPayments(calendarPayments);
    } catch (error) {
      console.error('Failed to load payments:', error);
      setPayments([]);
    }
  };

  const getPaymentsForDate = (date: moment.Moment): CalendarPayment[] => {
    return payments.filter((p) => moment(p.date).isSame(date, 'day'));
  };

  const renderCalendar = () => {
    const startOfMonth = currentDate.clone().startOf('month').startOf('week');
    const endOfMonth = currentDate.clone().endOf('month').endOf('week');
    const days: moment.Moment[] = [];
    const day = startOfMonth.clone();

    while (day.isSameOrBefore(endOfMonth, 'day')) {
      days.push(day.clone());
      day.add(1, 'day');
    }

    const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    return (
      <Box className="calendar-container">
        <Box className="calendar-header">
          {weekDays.map((day) => (
            <Box key={day} className="weekday-header">
              <Typography variant="caption" fontWeight={600}>
                {day}
              </Typography>
            </Box>
          ))}
        </Box>
        <Box className="calendar-grid">
          {days.map((day) => {
            const dayPayments = getPaymentsForDate(day);
            const isCurrentMonth = day.isSame(currentDate, 'month');
            const isToday = day.isSame(moment(), 'day');

            return (
              <Box
                key={day.format('YYYY-MM-DD')}
                className={`calendar-day ${!isCurrentMonth ? 'other-month' : ''} ${isToday ? 'today' : ''}`}
              >
                <Typography variant="body2" className="day-number">
                  {day.format('D')}
                </Typography>
                {dayPayments.length > 0 && (
                  <Box className="payments-list">
                    {dayPayments.slice(0, 2).map((payment, idx) => (
                      <Box
                        key={idx}
                        className={`payment-indicator ${payment.status}`}
                        onClick={() => navigate(`/customer/applications/${payment.applicationId}/payment`)}
                      >
                        <Typography variant="caption" noWrap>
                          {formatCurrency(payment.amount)}
                        </Typography>
                      </Box>
                    ))}
                    {dayPayments.length > 2 && (
                      <Typography variant="caption" className="more-indicator">
                        +{dayPayments.length - 2} more
                      </Typography>
                    )}
                  </Box>
                )}
              </Box>
            );
          })}
        </Box>
      </Box>
    );
  };

  const handleDeferPayment = async (payment: CalendarPayment, reason?: string) => {
    if (!payment.application || !payment.date) return;

    try {
      setDeferring(true);
      
      // Create deferral record
      const deferral = await membershipService.deferPayment(
        payment.application.id,
        payment.date,
        reason
      );

      // Update payment schedule
      const result = deferralService.updatePaymentScheduleAfterDeferral(
        payment.application.id,
        payment.date
      );

      if (result.updated) {
        toast.success('Payment deferred successfully!');
        setDeferDialogOpen(false);
        setSelectedPayment(null);
        // Reload payments
        loadPayments();
      } else {
        toast.error('Failed to update payment schedule');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to defer payment');
    } finally {
      setDeferring(false);
    }
  };

  const canDeferPayment = (payment: CalendarPayment): boolean => {
    if (!payment.application) return false;
    const hasMembership = payment.application.bloxMembership?.isActive || false;
    const isEligible = ['upcoming', 'active'].includes(payment.status);
    const canDefer = deferralService.canDeferPayment();
    return hasMembership && isEligible && canDefer;
  };

  const upcomingPayments = payments
    .filter((p) => ['upcoming', 'active'].includes(p.status))
    .sort((a, b) => moment(a.date).valueOf() - moment(b.date).valueOf())
    .slice(0, 5);

  return (
    <Box className="payment-calendar-page">
      <Button
        variant="text"
        startIcon={<ArrowBack />}
        onClick={() => navigate(-1)}
        className="back-button"
      >
        Back
      </Button>

      <Box className="page-header">
        <Typography variant="h4" className="page-title">
          Payment Calendar
        </Typography>
        <Box className="month-navigation">
          <IconButton onClick={() => setCurrentDate(currentDate.clone().subtract(1, 'month'))}>
            <ChevronLeft />
          </IconButton>
          <Typography variant="h6" className="current-month">
            {currentDate.format('MMMM YYYY')}
          </Typography>
          <IconButton onClick={() => setCurrentDate(currentDate.clone().add(1, 'month'))}>
            <ChevronRight />
          </IconButton>
        </Box>
      </Box>

      <Box className="calendar-layout">
        <Box className="calendar-section">
          <Paper className="calendar-paper">
            {renderCalendar()}
          </Paper>
        </Box>

        <Box className="upcoming-section">
          <Paper className="upcoming-payments-paper">
            <Typography variant="h6" className="section-title">
              Upcoming Payments
            </Typography>
            {upcomingPayments.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No upcoming payments
              </Typography>
            ) : (
              <Box className="upcoming-list">
                {upcomingPayments.map((payment, idx) => (
                  <Card key={idx} className="payment-card" sx={{ mb: 2 }}>
                    <CardContent>
                      <Box className="payment-card-header">
                        <Typography variant="body2" fontWeight={600}>
                          {payment.applicationName}
                        </Typography>
                        <StatusBadge status={payment.status} type="payment" />
                      </Box>
                      <Typography variant="h6" className="payment-amount">
                        {formatCurrency(payment.amount)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Due: {formatDate(payment.date)}
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                        {canDeferPayment(payment) && (
                          <CustomButton
                            variant="outlined"
                            size="small"
                            onClick={() => {
                              setSelectedPayment(payment);
                              setDeferDialogOpen(true);
                            }}
                            startIcon={<EventAvailable />}
                            sx={{ flex: 1 }}
                          >
                            Defer
                          </CustomButton>
                        )}
                        <Button
                          variant="outlined"
                          size="small"
                          fullWidth={!canDeferPayment(payment)}
                          sx={{ flex: canDeferPayment(payment) ? 1 : 'none' }}
                          onClick={() => navigate(`/customer/applications/${payment.applicationId}/payment`)}
                        >
                          Pay Now
                        </Button>
                      </Box>
                    </CardContent>
                  </Card>
                ))}
              </Box>
            )}
          </Paper>
        </Box>
      </Box>

      {selectedPayment && (
        <DeferPaymentDialog
          open={deferDialogOpen}
          onClose={() => {
            setDeferDialogOpen(false);
            setSelectedPayment(null);
          }}
          onConfirm={(reason) => handleDeferPayment(selectedPayment, reason)}
          payment={{
            id: selectedPayment.paymentId || selectedPayment.date,
            dueDate: selectedPayment.date,
            amount: selectedPayment.amount,
            applicationId: selectedPayment.applicationId,
          }}
          loading={deferring}
        />
      )}
    </Box>
  );
};


