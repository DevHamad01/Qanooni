// Core data models for Lawyer.ai

export interface Case {
  id: string;
  title: string;
  caseNumber: string;
  type: 'civil' | 'criminal' | 'family' | 'corporate' | 'constitutional' | 'tax';
  status: 'open' | 'in-progress' | 'hearing' | 'closed' | 'appealed';
  court: string;
  judge?: string;
  filingDate: Date;
  nextHearing?: Date;
  description: string;
  clientId: string;
  lawyerId: string;
  documents: string[];
  tags: string[];
}

export interface Lawyer {
  id: string;
  name: string;
  barNumber: string;
  specialization: string[];
  court: string;
  experience: number;
  rating: number;
  casesWon: number;
  totalCases: number;
  avatar?: string;
  contact: {
    phone: string;
    email: string;
    address: string;
  };
}

export interface Court {
  id: string;
  name: string;
  type: 'supreme' | 'high' | 'district' | 'session' | 'magistrate' | 'tribunal';
  location: {
    address: string;
    city: string;
    state: string;
    lat: number;
    lng: number;
  };
  judges: string[];
}

export interface LawSection {
  id: string;
  actName: string;
  sectionNumber: string;
  title: string;
  content: string;
  category: string;
  relatedSections: string[];
}
