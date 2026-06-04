export interface ItemDetail {
  itemName: string;
  quantity?: string;
  weight?: string;
  size?: string;
}

export interface GateRecord {
  id: number;
  sno: number;
  deliveryType: 'vehicle' | 'person'; // Support both vehicle and in-person hand delivery!
  status: 'INSIDE' | 'EXITED';
  
  // Vehicle delivery fields
  vehicleNo?: string;
  driverName?: string;
  
  // Hand-carry / Person delivery fields
  personName?: string;
  personCnic?: string;
  personPhone?: string;

  // Global shared fields
  supplier?: string;
  dateIn: string;
  timeIn: string;
  particularsIn: string;
  challanNo?: string;
  remarksIn?: string;
  bills: string[]; // Support multiple attached bill/invoice scanned image stack

  // Exit fields
  dateOut?: string;
  timeOut?: string;
  particularsOut?: string;
  challanNoOut?: string;
  remarksOut?: string;
  exitBills?: string[]; // Optional multiple exit bills image stack
  exitTime?: string; // ISO timestamp
}

export interface AdminSettings {
  portalPassword?: string;
  correctionPassword?: string;
  developerName?: string;
  developerEmail?: string;
  developerWhatsapp?: string;
}
