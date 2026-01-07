// User Types
export interface User {
  _id?: string;
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: 'patient' | 'doctor' | 'hospital' | 'lab_assistant' | 'admin' | 'pharmacy';
  dateOfBirth?: Date;
  gender?: 'male' | 'female' | 'other';
  address?: Address;
  profileImage?: string;
  ratingAverage?: number;
  ratingCount?: number;
  isVerified: boolean;
  isActive: boolean;
  lastLogin?: Date;
  
  // Doctor-specific fields
  specialization?: string;
  qualification?: string;
  experience?: number;
  consultationFee?: number;
  availability?: Availability[];
  
  // Hospital-specific fields
  hospitalName?: string;
  hospitalType?: 'general' | 'specialty' | 'emergency' | 'multispecialty';
  departments?: string[];
  totalBeds?: number;
  availableBeds?: number;
  
  // Lab Assistant-specific fields
  labName?: string;
  certifications?: string[];
  
  // Patient-specific fields
  medicalHistory?: MedicalHistory[];
  allergies?: string[];
  emergencyContact?: EmergencyContact;
  insuranceInfo?: InsuranceInfo;
  
  createdAt: Date;
  updatedAt: Date;
}

export interface Address {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

export interface Availability {
  day?: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
  specificDate?: string;
  timeSlots: TimeSlot[];
}

export interface TimeSlot {
  startTime: string;
  endTime: string;
  isAvailable: boolean;
}

export interface MedicalHistory {
  condition: string;
  diagnosedDate: Date;
  currentStatus: 'active' | 'recovered' | 'chronic';
}

export interface EmergencyContact {
  name: string;
  phone: string;
  relationship: string;
}

export interface InsuranceInfo {
  provider: string;
  policyNumber: string;
  coverage: string;
}

// Appointment Types
export interface Appointment {
  _id: string;
  patient: string | User;
  doctor: string | User;
  appointmentDate: Date;
  timeSlot: {
    startTime: string;
    endTime: string;
  };
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';
  consultationType: 'video' | 'in_person';
  symptoms: string;
  urgency: 'low' | 'medium' | 'high' | 'emergency';
  payment: PaymentInfo;
  prescription?: string | Prescription;
  videoCallDetails?: VideoCallDetails;
  notes?: {
    patientNotes?: string;
    doctorNotes?: string;
  };
  feedback?: Feedback;
  remindersSent: number;
  cancelReason?: string;
  rescheduledFrom?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaymentInfo {
  advanceAmount: number;
  remainingAmount: number;
  totalAmount: number;
  advancePaymentStatus: 'pending' | 'paid' | 'failed';
  finalPaymentStatus: 'pending' | 'paid' | 'failed';
  paymentId?: string;
  orderId?: string;
}

export interface VideoCallDetails {
  roomId?: string;
  meetingUrl?: string;
  startedAt?: Date;
  endedAt?: Date;
}

export interface Feedback {
  rating: number;
  comment: string;
  submittedAt: Date;
}

// Prescription Types
export interface Prescription {
  _id: string;
  appointment: string | Appointment;
  patient: string | User;
  doctor: string | User;
  diagnosis: string;
  medications: Medication[];
  labTests: LabTest[];
  advice: string;
  followUpRequired: boolean;
  followUpDate?: Date;
  prescriptionImage: string;
  validUntil: Date;
  isActive: boolean;
  downloadCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Medication {
  medicine: string | Medicine;
  dosage: string;
  frequency: 'once_daily' | 'twice_daily' | 'thrice_daily' | 'four_times_daily' | 'as_needed' | 'custom';
  customFrequency?: string;
  duration: string;
  instructions?: string;
  beforeFood: boolean;
  afterFood: boolean;
}

export interface LabTest {
  testName: string;
  testCode?: string;
  instructions?: string;
  urgent: boolean;
}

// Medicine Types
export interface Medicine {
  _id: string;
  name: string;
  genericName: string;
  manufacturer: string;
  category: 'antibiotic' | 'painkiller' | 'vitamin' | 'supplement' | 'prescription' | 'otc' | 'other';
  description: string;
  dosageForm: 'tablet' | 'capsule' | 'syrup' | 'injection' | 'cream' | 'drops' | 'inhaler' | 'other';
  strength: {
    value: number;
    unit: 'mg' | 'g' | 'ml' | 'units' | '%' | 'other';
  };
  price: {
    mrp: number;
    sellingPrice: number;
    discount: number;
  };
  inventory: {
    stock: number;
    lowStockThreshold: number;
  };
  images: string[];
  sideEffects: string[];
  contraindications: string[];
  interactions: string[];
  storageInstructions?: string;
  expiryDate: Date;
  prescriptionRequired: boolean;
  isActive: boolean;
  tags: string[];
  avgRating: number;
  totalReviews: number;
  createdAt: Date;
  updatedAt: Date;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  errors?: any[];
}

// Authentication Types
export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData extends LoginCredentials {
  firstName: string;
  lastName: string;
  phone: string;
  role: 'patient' | 'doctor' | 'hospital' | 'lab_assistant';
  confirmPassword?: string; // Optional for form validation
  
  // Role-specific registration fields
  specialization?: string;
  qualification?: string;
  experience?: number;
  consultationFee?: number;
  hospitalName?: string;
  hospitalType?: 'general' | 'specialty' | 'emergency' | 'multispecialty';
  departments?: string[];
  totalBeds?: number;
  labName?: string;
  certifications?: string[];
  dateOfBirth?: Date;
  gender?: 'male' | 'female' | 'other';
  address?: Address;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

// Form Types
export interface AppointmentBookingForm {
  doctorId: string;
  appointmentDate: string;
  timeSlot: string;
  symptoms: string;
  urgency: 'low' | 'medium' | 'high' | 'emergency';
  consultationType: 'video' | 'in_person';
}

export interface DoctorSearchFilters {
  specialization?: string;
  location?: string;
  consultationFee?: {
    min: number;
    max: number;
  };
  availability?: string;
  rating?: number;
}

// Blog Types
export interface Blog {
  _id: string;
  title: string;
  content: string;
  summary: string;
  author: string | User;
  category: 'general_health' | 'nutrition' | 'mental_health' | 'fitness' | 'disease_prevention' | 'treatment_updates' | 'medical_research' | 'other';
  tags: string[];
  featuredImage: string;
  readTime: number;
  isPublished: boolean;
  publishedAt?: Date;
  views: number;
  likes: Array<{
    user: string | User;
    likedAt: Date;
  }>;
  comments: BlogComment[];
  seoKeywords?: string[];
  metaDescription?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface BlogComment {
  _id: string;
  user: string | User;
  comment: string;
  commentedAt: Date;
  isApproved: boolean;
}

export interface BlogFilters {
  category?: string;
  author?: string;
  search?: string;
  tags?: string;
  published?: 'true' | 'false';
  page?: number;
  limit?: number;
  sort?: string;
}