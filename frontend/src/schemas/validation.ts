import { z } from 'zod';

// Zod schemas strictly aligned with backend Jakarta Bean Validation constraints.

export const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(120, 'Full name cannot exceed 120 characters'),
  email: z.string().trim().email('Enter a valid email address'),
  phoneNumber: z
    .string()
    .trim()
    .min(7, 'Phone number must be at least 7 characters')
    .max(25, 'Phone number cannot exceed 25 characters'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password cannot exceed 100 characters'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be between 2 and 120 characters')
    .max(120),
  phoneNumber: z
    .string()
    .trim()
    .min(7, 'Phone number must be between 7 and 25 characters')
    .max(25),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'New password must be between 8 and 100 characters')
    .max(100),
});

export const createClaimSchema = z.object({
  policyId: z.string().trim().min(1, 'Please select or enter a policy ID'),
  incidentDate: z.string().min(1, 'Incident date is required'),
  incidentType: z.enum([
    'ACCIDENT',
    'THEFT',
    'FIRE',
    'NATURAL_CALAMITY',
    'THIRD_PARTY_DAMAGE',
  ]),
  incidentDescription: z
    .string()
    .trim()
    .min(5, 'Description must be at least 5 characters')
    .max(1000, 'Description cannot exceed 1000 characters'),
  requestedAmount: z
    .number({ message: 'Requested amount must be a valid number' })
    .min(1, 'Requested amount must be at least ₹1'),
  draft: z.boolean(),
});

export const createOfficerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().trim().email('Enter a valid email address'),
  phoneNumber: z.string().trim().min(7).max(25),
  initialPassword: z
    .string()
    .min(8, 'Initial password must be at least 8 characters')
    .max(100),
  employeeCode: z
    .string()
    .trim()
    .min(2, 'Employee code is required')
    .max(40),
  department: z.string().trim().min(2, 'Department is required'),
  designation: z.string().trim().min(2, 'Designation is required'),
});

export const createPolicySchema = z.object({
  policyNumber: z.string().trim().min(3, 'Policy number is required'),
  customerId: z.string().trim().min(2, 'Customer ID is required'),
  policyType: z.enum([
    'COMPREHENSIVE_VEHICLE',
    'THIRD_PARTY_VEHICLE',
    'ZERO_DEPRECIATION_VEHICLE',
  ]),
  vehicleRegistrationNumber: z
    .string()
    .trim()
    .min(4, 'Vehicle registration number is required'),
  vehicleModel: z.string().trim().min(2, 'Vehicle model is required'),
  startDate: z.string().min(1, 'Start date is required'),
  expiryDate: z.string().min(1, 'Expiry date is required'),
  coverageAmount: z
    .number({ message: 'Coverage amount must be a valid number' })
    .min(1, 'Coverage amount must be positive'),
  restrictions: z.string().optional(),
});
