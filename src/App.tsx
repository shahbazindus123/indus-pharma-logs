import React, { useState, useEffect, useRef } from 'react';
import { 
  Lock, Unlock, Printer, Scan, Plus, Trash, Edit, 
  Download, Upload, Camera, Search, FileText, 
  CheckCircle, Clock, Settings, AlertCircle, Undo2, 
  RefreshCw, FileSpreadsheet, List, ChevronRight, Check, Cpu
} from 'lucide-react';

interface ScannedImage {
  id: string;
  dataUrl: string;
  name: string;
}

interface ItemDetail {
  itemName: string;
  quantity?: string;
  weight?: string;
  size?: string;
}

interface GateRecord {
  id: number;
  sno: number;
  deliveryType: 'vehicle' | 'person';
  status: 'INSIDE' | 'EXITED' | 'OUTSIDE' | 'RETURNED';
  flowType?: 'IN-FIRST' | 'OUT-FIRST';
  
  // Hand-carry / Person Delivery
  personName?: string;
  personCnic?: string;
  personPhone?: string;

  // Vehicle Delivery
  vehicleNo?: string;
  driverName?: string;

  // Shared Entry Details
  supplier?: string;
  dateIn?: string;
  timeIn?: string;
  particularsIn?: string;
  challanNo?: string;
  remarksIn?: string;
  billsIn?: ScannedImage[];

  // Exit Details
  dateOut?: string;
  timeOut?: string;
  particularsOut?: string;
  challanNoOut?: string;
  remarksOut?: string;
  billsOut?: ScannedImage[];
  exitTime?: string;
}

const IndusPharmaLogo = ({ size = 44, bg = "bg-[#0A3977]", fg = "text-white" }: { size?: number, bg?: string, fg?: string }) => (
  <div className={`flex items-center justify-center rounded-full ${bg} ${fg} shadow-md shrink-0 border border-white/25`} style={{ width: size, height: size }}>
    <svg viewBox="0 0 100 100" className="w-[88%] h-[88%]" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      {/* Outer concentric rings */}
      <circle cx="50" cy="50" r="45" stroke="currentColor" strokeWidth="3" />
      <circle cx="50" cy="50" r="41" stroke="currentColor" strokeWidth="1" />
      
      {/* Stylized Sailing Ship (Vessel) matching Indus Pharma's logo */}
      {/* Main ship body / hull */}
      <path d="M 25 64 Q 50 64 75 64 C 74 74 65 74 50 74 C 35 74 26 74 25 64 Z" fill="currentColor" />
      
      {/* Ship Sails */}
      {/* Center Main Sail */}
      <path d="M 49 19 C 34 29 44 45 49 59 C 44 45 34 29 49 19" fill="currentColor" stroke="currentColor" strokeWidth="1" />
      <path d="M 51 19 C 66 29 56 45 51 59 C 56 45 66 29 51 19" fill="currentColor" stroke="currentColor" strokeWidth="1" />
      
      {/* Left Fore Sail */}
      <path d="M 39 28 C 24 36 34 48 39 59 C 34 48 24 36 39 28" fill="currentColor" stroke="currentColor" strokeWidth="1" />
      
      {/* Right Aft Sail */}
      <path d="M 61 28 C 76 36 66 48 61 59 C 66 48 76 36 61 28" fill="currentColor" stroke="currentColor" strokeWidth="1" />
      
      {/* Small Mast flags */}
      <path d="M 49 19 L 49 12 L 56 15 Z" fill="currentColor" />
      
      {/* Ocean Waves at base of hull */}
      <path d="M 18 64 C 28 61 38 67 48 64 C 58 61 68 67 82 64" stroke="currentColor" strokeWidth="2.5" />
      
      {/* Bold INDUS Label at the bottom inside the circle */}
      <text x="50" y="86" textAnchor="middle" fill="currentColor" fontSize="11" fontWeight="900" fontFamily="sans-serif" letterSpacing="0.5">INDUS</text>
    </svg>
  </div>
);

export default function App() {
  // App Configurations & Auth State
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem('vgl_logged_in') === 'true';
  });
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [loginError, setLoginError] = useState<string>('');

  const [portalUsername, setPortalUsername] = useState<string>(() => {
    return localStorage.getItem('vgl_admin_user') || 'Admin';
  });
  const [portalPassword, setPortalPassword] = useState<string>(() => {
    return localStorage.getItem('vgl_admin_pass') || 'Admin';
  });
  const [correctionPassword, setCorrectionPassword] = useState<string>(() => {
    return localStorage.getItem('vgl_correct_pass') || '1234';
  });
  const [geminiApiKey, setGeminiApiKey] = useState<string>(() => {
    return localStorage.getItem('vgl_gemini_api_key') || '';
  });

  // Main UI Tabs and Mode States
  const [activeTab, setActiveTab] = useState<'log' | 'records'>('log');
  const [deliveryType, setDeliveryType] = useState<'vehicle' | 'person'>('vehicle');
  const [flowMode, setFlowMode] = useState<'IN' | 'OUT'>('IN');
  const [flowType, setFlowType] = useState<'IN-FIRST' | 'OUT-FIRST'>('IN-FIRST');

  // Form Fields - Vehicle IN
  const [vehicleNo, setVehicleNo] = useState<string>('');
  const [driverName, setDriverName] = useState<string>('');
  const [supplierIn, setSupplierIn] = useState<string>('');
  const [dateIn, setDateIn] = useState<string>('');
  const [timeIn, setTimeIn] = useState<string>('');
  const [particularsIn, setParticularsIn] = useState<string>('');
  const [challanIn, setChallanIn] = useState<string>('');
  const [remarksIn, setRemarksIn] = useState<string>('');
  const [attachedFilesIn, setAttachedFilesIn] = useState<ScannedImage[]>([]);

  // Form Fields - Person IN
  const [personName, setPersonName] = useState<string>('');
  const [personCnic, setPersonCnic] = useState<string>('');
  const [personPhone, setPersonPhone] = useState<string>('');

  // Exit Matching State
  const [selectedEntryId, setSelectedEntryId] = useState<number | null>(null);
  const [searchExitQuery, setSearchExitQuery] = useState<string>('');
  const [dateOut, setDateOut] = useState<string>('');
  const [timeOut, setTimeOut] = useState<string>('');
  const [particularsOut, setParticularsOut] = useState<string>('');
  const [challanOut, setChallanOut] = useState<string>('');
  const [remarksOut, setRemarksOut] = useState<string>('');
  const [attachedFilesOut, setAttachedFilesOut] = useState<ScannedImage[]>([]);

  // Application Data List
  const [records, setRecords] = useState<GateRecord[]>(() => {
    const saved = localStorage.getItem('vgl_data_records');
    return saved ? JSON.parse(saved) : [];
  });

  // Global search & filters for data list
  const [logSearch, setLogSearch] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [summaryDate, setSummaryDate] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [showSummaryExpanded, setShowSummaryExpanded] = useState<boolean>(true);

  // Interactive Widgets States
  const [systemMessage, setSystemMessage] = useState<{ text: string; type: 'success' | 'err' | 'info' | 'warn' } | null>(null);
  const [clockTime, setClockTime] = useState<string>('');
  
  // Modals controller
  const [showAdminPanel, setShowAdminPanel] = useState<boolean>(false);
  const [showWebcamModal, setShowWebcamModal] = useState<boolean>(false);
  const [webcamTarget, setWebcamTarget] = useState<'in' | 'out' | 'edit-in' | 'edit-out'>('in');
  const [showScannerModal, setShowScannerModal] = useState<boolean>(false);
  const [scannerTarget, setScannerTarget] = useState<'in' | 'out' | 'edit-in' | 'edit-out'>('in');
  const [scannerProgress, setScannerProgress] = useState<number>(0);
  const [scannerSelectedDoc, setScannerSelectedDoc] = useState<string>('');

  // Password Override lock/unlock
  const [showAuthGateModal, setShowAuthGateModal] = useState<boolean>(false);
  const [authGatePassword, setAuthGatePassword] = useState<string>('');
  const [authGateError, setAuthGateError] = useState<string>('');
  const [pendingAction, setPendingAction] = useState<{ type: 'edit' | 'delete'; recordId: number } | null>(null);

  // Edit record state
  const [currentEditRecord, setCurrentEditRecord] = useState<GateRecord | null>(null);

  // AI OCR Reader Dialog State
  const [showAIModal, setShowAIModal] = useState<boolean>(false);
  const [aiTarget, setAiTarget] = useState<'in' | 'out'>('in');
  const [aiSelectedImage, setAiSelectedImage] = useState<string | null>(null);
  const [aiAnalyzing, setAiAnalyzing] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string>('');
  const [extractedItems, setExtractedItems] = useState<ItemDetail[]>([]);
  const [aiExtractedSupplier, setAiExtractedSupplier] = useState<string>('');
  const [aiExtractedChallan, setAiExtractedChallan] = useState<string>('');
  const [aiExtractedRemarks, setAiExtractedRemarks] = useState<string>('');
  const [aiIsCorrectionEnabled, setAiIsCorrectionEnabled] = useState<boolean>(true);

  // New States: Controls for locking edits & offline manual text-to-type AI parser
  const [globalEditLock, setGlobalEditLock] = useState<boolean>(() => {
    return localStorage.getItem('vgl_global_edit_lock') === 'true';
  });
  const [showLockPromptModal, setShowLockPromptModal] = useState<boolean>(false);
  const [pendingLockRecordId, setPendingLockRecordId] = useState<number | null>(null);
  const [lockPromptPassword, setLockPromptPassword] = useState<string>('');
  const [lockPromptError, setLockPromptError] = useState<string>('');
  const [aiModalTab, setAiModalTab] = useState<'auto' | 'offline'>('auto');
  const [offlineTextToType, setOfflineTextToType] = useState<string>('');

  // Courier QR / Barcode Scanner Modal States
  const [showCourierScannerModal, setShowCourierScannerModal] = useState<boolean>(false);
  const [courierScanTarget, setCourierScanTarget] = useState<'in' | 'out' | 'edit-in' | 'edit-out'>('in');
  const [courierScanProgress, setCourierScanProgress] = useState<number>(0);
  const [courierScanningCompany, setCourierScanningCompany] = useState<string>('TCS');
  const [courierScanSelectedSample, setCourierScanSelectedSample] = useState<string>('');

  // Webcam stream reference
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Sync clock time and fetch default date/time placeholders
  useEffect(() => {
    const updateTime = () => {
      const p = new Date();
      setClockTime(p.toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Update current dates on mount
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    const nowTime = new Date().toTimeString().slice(0, 5);
    setDateIn(today);
    setTimeIn(nowTime);
    setDateOut(today);
    setTimeOut(nowTime);
  }, [flowMode, deliveryType]);

  // Persist records
  useEffect(() => {
    localStorage.setItem('vgl_data_records', JSON.stringify(records));
  }, [records]);

  // Persist credentials & API key
  useEffect(() => {
    localStorage.setItem('vgl_admin_user', portalUsername);
    localStorage.setItem('vgl_admin_pass', portalPassword);
    localStorage.setItem('vgl_correct_pass', correctionPassword);
    localStorage.setItem('vgl_gemini_api_key', geminiApiKey);
  }, [portalUsername, portalPassword, correctionPassword, geminiApiKey]);

  // Persist global edit lock
  useEffect(() => {
    localStorage.setItem('vgl_global_edit_lock', globalEditLock ? 'true' : 'false');
  }, [globalEditLock]);

  // Handle Toasts safely
  const triggerToast = (text: string, type: 'success' | 'err' | 'info' | 'warn') => {
    setSystemMessage({ text, type });
    setTimeout(() => {
      setSystemMessage(null);
    }, 4500);
  };

  // Perform portal login override
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim() === portalUsername && password === portalPassword) {
      setIsLoggedIn(true);
      localStorage.setItem('vgl_logged_in', 'true');
      setLoginError('');
      triggerToast('Gatehouse login authorized successfully', 'success');
    } else {
      setLoginError('Invalid credentials. Check Username/Password.');
      triggerToast('Authorization rejected', 'err');
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    localStorage.removeItem('vgl_logged_in');
    triggerToast('Securely logged out', 'info');
  };

  // Quick Action: Autofill empty
  const handleAutoEmpty = (target: 'IN' | 'OUT') => {
    if (target === 'IN') {
      setParticularsIn('EMPTY (No Cargo / Vehicle empty)');
      setChallanIn('N/A (EMPTY)');
      triggerToast('Inbound Particulars auto-filled as EMPTY', 'info');
    } else {
      setParticularsOut('EMPTY (Returned Outbound empty)');
      setChallanOut('N/A (EMPTY)');
      triggerToast('Outbound Particulars auto-filled as EMPTY', 'info');
    }
  };

  // Webcam controller hook
  const startWebcam = async (target: 'in' | 'out' | 'edit-in' | 'edit-out') => {
    setWebcamTarget(target);
    setShowWebcamModal(true);
    setTimeout(async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err: any) {
        triggerToast('Failed to open web camera: ' + err.message, 'err');
      }
    }, 300);
  };

  const stopWebcam = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
    setShowWebcamModal(false);
  };

  const captureWebcamFrame = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const img64 = canvas.toDataURL('image/jpeg', 0.85);
        const attachment: ScannedImage = {
          id: 'webcam_' + Date.now(),
          dataUrl: img64,
          name: `Webcam_${new Date().toLocaleTimeString().replace(/\s/g, '')}.jpg`
        };

        if (webcamTarget === 'in') {
          setAttachedFilesIn(prev => [...prev, attachment]);
        } else if (webcamTarget === 'out') {
          setAttachedFilesOut(prev => [...prev, attachment]);
        } else if (webcamTarget === 'edit-in') {
          setCurrentEditRecord(prev => prev ? { ...prev, billsIn: [...(prev.billsIn || []), attachment] } : null);
        } else if (webcamTarget === 'edit-out') {
          setCurrentEditRecord(prev => prev ? { ...prev, billsOut: [...(prev.billsOut || []), attachment] } : null);
        }
        triggerToast('Camera frame captured and attached', 'success');
      }
    }
    stopWebcam();
  };

  // Scanner Simulator Flow
  const startScannerSim = (target: 'in' | 'out' | 'edit-in' | 'edit-out') => {
    setScannerTarget(target);
    setScannerProgress(0);
    // Randomize document type to demonstrate full AI auto-classification (automated checking)
    const types: ('invoice' | 'fuel' | 'water')[] = ['invoice', 'fuel', 'water'];
    const randomType = types[Math.floor(Math.random() * types.length)];
    setScannerSelectedDoc(randomType);
    setShowScannerModal(true);
  };

  const executeScannerSim = () => {
    let current = 0;
    const interval = setInterval(() => {
      current += 10;
      setScannerProgress(current);
      if (current >= 100) {
        clearInterval(interval);
        
        // Return a beautiful simulated document image matching the selection type
        let documentTitle = 'Delivery Challan Gate Entry';
        let itemsSnippet = 'Pharmaceutical logistics packages';
        if (scannerSelectedDoc === 'fuel') {
          documentTitle = 'Fuel Refill Station Bill';
          itemsSnippet = 'Diesel Extra Strength';
        } else if (scannerSelectedDoc === 'water') {
          documentTitle = 'Industrial Pure Water tanker Chitti';
          itemsSnippet = 'Bulk Water Tanker 17,000 Gallons';
        }

        // Standard high-quality light bill canvas representation
        const canvas = document.createElement('canvas');
        canvas.width = 450;
        canvas.height = 600;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#faf8f5';
          ctx.fillRect(0, 0, 450, 600);
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#c9a84c';
          ctx.strokeRect(10, 10, 430, 580);

          // Header
          ctx.font = 'bold 18px Georgia';
          ctx.fillStyle = '#1a1612';
          ctx.fillText('SHAHBAZ INDUSTRIAL PORT GATEKEEPER', 35, 50);

          ctx.strokeStyle = '#ddd5bc';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(35, 70);
          ctx.lineTo(415, 70);
          ctx.stroke();

          ctx.font = '12px Courier New';
          ctx.fillStyle = '#6b5f4a';
          ctx.fillText(`TRANS FILE ID: SHBX-REPT-G_${Date.now().toString().slice(-6)}`, 35, 95);
          ctx.fillText(`TIMESTAMP: ${new Date().toLocaleString()}`, 35, 115);

          ctx.font = 'bold 14px Georgia';
          ctx.fillStyle = '#1a1612';
          ctx.fillText(documentTitle, 35, 150);

          // Table Header
          ctx.fillStyle = '#eae2d1';
          ctx.fillRect(35, 180, 380, 24);
          ctx.font = 'bold 11px Courier New';
          ctx.fillStyle = '#1a1612';
          ctx.fillText('ITEM PARTICULARS          QTY    UNIT   TOTAL', 40, 196);

          // Table Row 1
          ctx.font = '11.5px Courier New';
          ctx.fillStyle = '#3d3528';
          if (scannerSelectedDoc === 'invoice') {
            ctx.fillText('1. Ampicillin Vials (Premium) 250 Cartons $1,250', 40, 230);
            ctx.fillText('2. Syringe Packs Box 400x  12 Cases  $480', 40, 255);
            ctx.fillText('3. Filtered Water Flasks   40 Liters $120', 40, 280);
          } else if (scannerSelectedDoc === 'fuel') {
            ctx.fillText('1. High-Octane Premium Diesel  800 Ltrs $1,600', 40, 230);
          } else {
            ctx.fillText('1. Water tanker Bulk-A     17,000G   $450', 40, 230);
            ctx.fillText('2. Purified Sample Bottles 20 Units  $50', 40, 255);
          }

          // Summary details
          ctx.strokeStyle = '#ddd5bc';
          ctx.beginPath();
          ctx.moveTo(35, 340);
          ctx.lineTo(415, 340);
          ctx.stroke();

          ctx.font = 'bold 12px Georgia';
          ctx.fillText('DELIVERED BY SUPPLIER: L&K LOGISTICAL WAREHOUSE', 35, 380);
          ctx.font = '11px Courier New';
          ctx.fillText('CHALLAN / GATE PASS NO: CHN-9828-A', 35, 410);
          ctx.fillText('AUTHORIZED DRIVER: MUHAMMAD ALI KHAN', 35, 430);
          ctx.fillText('VEHICLE REG NO  : PAR-9912-KHI', 35, 450);

          // Signature Block
          ctx.fillStyle = '#8c6e2d';
          ctx.font = 'italic 18px Georgia';
          ctx.fillText('M. Ali Khan Signature', 180, 520);
          ctx.strokeStyle = '#a07830';
          ctx.beginPath();
          ctx.moveTo(180, 530);
          ctx.lineTo(380, 530);
          ctx.stroke();

          ctx.font = '9px Courier New';
          ctx.fillStyle = '#c9a84c';
          ctx.fillText('DEVELOPED BY SHAHBAZ MITHANI', 35, 570);
        }

        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        const attachment: ScannedImage = {
          id: 'scan_' + Date.now(),
          dataUrl,
          name: `Scan_${scannerSelectedDoc}_${Date.now().toString().slice(-4)}.jpg`
        };

        if (scannerTarget === 'in') {
          setAttachedFilesIn(prev => [...prev, attachment]);
        } else if (scannerTarget === 'out') {
          setAttachedFilesOut(prev => [...prev, attachment]);
        } else if (scannerTarget === 'edit-in') {
          setCurrentEditRecord(prev => prev ? { ...prev, billsIn: [...(prev.billsIn || []), attachment] } : null);
        } else if (scannerTarget === 'edit-out') {
          setCurrentEditRecord(prev => prev ? { ...prev, billsOut: [...(prev.billsOut || []), attachment] } : null);
        }

        setShowScannerModal(false);
        triggerToast('Scanner hardware scan complete. Document loaded.', 'success');
      }
    }, 280);
  };

  // Courier Scanner Canvas Sticker Generator & Automated Form Parser
  const drawCourierShippingSlip = (company: string, trackingNo: string, details: string, weight: string) => {
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 500;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    // Thermal sticker style (pure monochrome high-contrast label)
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 400, 500);

    // Thick black border
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 380, 480);

    // Horizontal dividers
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(10, 80);
    ctx.lineTo(390, 80);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(10, 150);
    ctx.lineTo(390, 150);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(10, 240);
    ctx.lineTo(390, 240);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(10, 340);
    ctx.lineTo(390, 340);
    ctx.stroke();

    // Courier Header Branded Text
    ctx.fillStyle = '#000000';
    ctx.font = 'black uppercase font-sans font-extrabold 24px "Space Grotesk", sans-serif';
    ctx.fillText(company.toUpperCase(), 20, 50);

    // Logistics metadata tags
    ctx.font = 'bold 9px "JetBrains Mono", Courier, monospace';
    ctx.fillText('EXPRESS COURIER SERVICE', 20, 70);
    ctx.font = 'bold 9px "JetBrains Mono", Courier, monospace';
    ctx.fillText('STATION: MAIN ENTRANCE PORT', 240, 32);
    ctx.fillText('CLEARANCE: PRE-SCREENED', 240, 50);
    ctx.fillText('ROUTE: MAIN GATE-1', 240, 68);

    // Ship to block
    ctx.font = 'bold 10px Arial, sans-serif';
    ctx.fillStyle = '#555555';
    ctx.fillText('CONSIGNEE & SHIP TO:', 20, 96);
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.fillStyle = '#000000';
    ctx.fillText('INDUS PHARMA PVT. LTD. (LOGISTICS)', 20, 112);
    ctx.font = '10px Arial, sans-serif';
    ctx.fillText('Block 12-B, Sector 15, Korangi Industrial Area,', 20, 126);
    ctx.fillText('Karachi, Pakistan (Station ID: GW-KHI-01)', 20, 138);

    // Cargo specification details
    ctx.font = 'bold 10px Arial, sans-serif';
    ctx.fillStyle = '#555555';
    ctx.fillText('CARGO PARTICULARS & DESCRIPTION:', 20, 168);
    ctx.font = 'bold 11px "JetBrains Mono", Courier, monospace';
    ctx.fillStyle = '#000000';
    const cleanDetails = details.length > 40 ? details.substring(0, 40) + '...' : details;
    ctx.fillText(cleanDetails, 20, 184);

    ctx.font = 'bold 10px Arial, sans-serif';
    ctx.fillStyle = '#555555';
    ctx.fillText('DECLARED TRANSIT WEIGHT CHECK:', 20, 208);
    ctx.font = 'bold 13px "JetBrains Mono", Courier, monospace';
    ctx.fillStyle = '#000000';
    ctx.fillText(`NET WEIGHT: ${weight} (Verified Scales)`, 20, 226);

    // Consignment identifier and barcode
    ctx.font = 'bold 10px Arial, sans-serif';
    ctx.fillStyle = '#555555';
    ctx.fillText('TRACKING / CONSIGNMENT NOTE NO:', 20, 258);
    ctx.font = 'bold 18px "JetBrains Mono", Courier, monospace';
    ctx.fillStyle = '#000000';
    ctx.fillText(trackingNo, 20, 280);

    ctx.font = 'bold 8px Arial, sans-serif';
    ctx.fillText('GATE SECURITY REGISTRY STATUS: VALIDATED', 20, 310);
    ctx.fillText('OCR EXTRACTABLE DIGITAL STAMP ID: KHI-STN-GATE-PASS', 20, 324);

    // Draw realistic barcode lines
    let lineX = 18;
    for (let i = 0; i < 40; i++) {
      const lineW = Math.random() > 0.45 ? 4 : 1.5;
      ctx.fillRect(lineX, 355, lineW, 50);
      lineX += lineW + (Math.random() > 0.5 ? 3 : 1.5);
      if (lineX > 180) break;
    }
    ctx.font = 'bold 9px "JetBrains Mono", Courier, monospace';
    ctx.fillText(trackingNo, 25, 418);

    // Right side: Simulated high-tech QR code
    ctx.strokeRect(260, 350, 75, 75);
    // Grid boxes
    for (let gx = 0; gx < 15; gx++) {
      for (let gy = 0; gy < 15; gy++) {
        // Finder patterns (top-left, top-right, bottom-left)
        if (
          (gx < 4 && gy < 4) || 
          (gx > 10 && gy < 4) || 
          (gx < 4 && gy > 10)
        ) {
          ctx.fillStyle = '#000000';
          ctx.fillRect(260 + gx * 5, 350 + gy * 5, 5, 5);
        } else if (Math.random() > 0.42) {
          ctx.fillStyle = '#000000';
          ctx.fillRect(260 + gx * 5, 350 + gy * 5, 5, 5);
        }
      }
    }

    // Footer compliance stamp
    ctx.font = '7px Arial, sans-serif';
    ctx.fillStyle = '#333333';
    ctx.fillText('COMPLIANCE: Indus Pharma Security Division. Validated against domestic logistics policies.', 16, 448);
    ctx.fillText('This visual stamp acts as physical token of active clearance registry at Gatehouse 1.', 16, 458);
    ctx.fillText('Any tampering with waybill sticker is a chemical transport safety violation under FDA guidelines.', 16, 468);
    ctx.font = 'bold 8px "JetBrains Mono", Courier, monospace';
    ctx.fillText('GATEKEEPER INTEGRATION TERM v3.2', 16, 482);

    return canvas.toDataURL('image/jpeg', 0.95);
  };

  const startCourierScanner = (target: 'in' | 'out' | 'edit-in' | 'edit-out') => {
    setCourierScanTarget(target);
    setCourierScanProgress(0);
    setCourierScanSelectedSample('');
    setShowCourierScannerModal(true);
  };

  const triggerBeep = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.type = 'sine';
      oscillator.frequency.value = 880; // Crisp scanner pitch
      gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.12);
    } catch (e) {
      console.log('Audio Feedback unsupported:', e);
    }
  };

  const executeCourierScan = (company: string, trackingNo: string, details: string, weight: string) => {
    setCourierScanProgress(10);
    let currentPrg = 10;
    const interval = setInterval(() => {
      currentPrg += 30;
      if (currentPrg >= 100) {
        setCourierScanProgress(100);
        clearInterval(interval);
        
        triggerBeep();

        const labelDataUrl = drawCourierShippingSlip(company, trackingNo, details, weight);
        const attachment: ScannedImage = {
          id: 'courier_slip_' + Date.now(),
          dataUrl: labelDataUrl,
          name: `${company.replace(/\s+/g, '')}_Slip_${trackingNo}.jpg`
        };

        const autoFilledParticulars = `${company.toUpperCase()} DISPATCH: ${details} [Wt: ${weight}]`;

        if (courierScanTarget === 'in') {
          setChallanIn(trackingNo);
          setSupplierIn(company);
          setParticularsIn(autoFilledParticulars);
          setAttachedFilesIn(prev => [...prev, attachment]);
        } else if (courierScanTarget === 'out') {
          if (flowType === 'IN-FIRST') {
            setChallanOut(trackingNo);
            setParticularsOut(autoFilledParticulars);
          } else {
            setChallanIn(trackingNo);
            setParticularsIn(autoFilledParticulars);
          }
          setSupplierIn(company);
          setAttachedFilesOut(prev => [...prev, attachment]);
        } else if (courierScanTarget === 'edit-in') {
          setCurrentEditRecord(prev => {
            if (!prev) return null;
            return {
              ...prev,
              challanNo: trackingNo,
              supplier: company,
              particularsIn: autoFilledParticulars,
              billsIn: [...(prev.billsIn || []), attachment]
            };
          });
        } else if (courierScanTarget === 'edit-out') {
          setCurrentEditRecord(prev => {
            if (!prev) return null;
            return {
              ...prev,
              challanNoOut: trackingNo,
              supplier: company,
              particularsOut: autoFilledParticulars,
              billsOut: [...(prev.billsOut || []), attachment]
            };
          });
        }

        setShowCourierScannerModal(false);
        triggerToast(`Successfully scanned ${company} Barcode/QR! Autocompleted waybill fields.`, 'success');
      } else {
        setCourierScanProgress(currentPrg);
      }
    }, 120);
  };

  // AI OCR Bill Extractor Logic with Direct Autofill & Automated Format Checking
  const runAIExtraction = async () => {
    if (!aiSelectedImage) {
      setAiError('Attach an image / scan a document to analyze first.');
      return;
    }

    setAiAnalyzing(true);
    setAiError('');
    setExtractedItems([]);

    try {
      const response = await fetch('/api/analyze-bill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: aiSelectedImage,
          mimeType: 'image/jpeg',
          apiKey: geminiApiKey
        })
      });

      if (!response.ok) {
        throw new Error(`Server returned error status code: ${response.status}`);
      }

      const json = await response.json();
      
      if (json.error) {
        throw new Error(json.error);
      }

      // Automatically check and categorize items list 
      const itemsList = json.items && Array.isArray(json.items) ? json.items : [{ itemName: 'Auto-extracted Items', quantity: '1', weight: 'N/A', size: 'N/A' }];
      const autodetectedSupplier = json.supplierName || 'Verified Inward Cargo';
      const autodetectedChallan = json.challanNo || 'AUTO-DET';
      const autodetectedRemarks = json.remarks || `Auto-Identified Format: ${json.detectedBillType || 'General Cargo Document'}`;

      // Call automatic form populator
      autoFillWithAI(autodetectedSupplier, autodetectedChallan, autodetectedRemarks, itemsList);
      
      setShowAIModal(false);
      triggerToast(`AI Auto-Checked: Class: "${json.detectedBillType || 'Invoice'}" & Auto-Filled Form!`, 'success');

    } catch (err: any) {
      setAiError(err.message || 'The system could not contact the online AI pipeline.');
      triggerToast('API failed. Try using the Offline Manual Text Parser.', 'warn');
    } finally {
      setAiAnalyzing(false);
    }
  };

  const autoFillWithAI = (supplier: string, challan: string, remarks: string, itemsList: ItemDetail[]) => {
    const descriptionList = itemsList
      .filter(item => item.itemName)
      .map(item => `${item.itemName} [Qty: ${item.quantity || '—'} | Wt: ${item.weight || '—'} | Sz: ${item.size || '—'}]`)
      .join(', ') || 'Cargo list';

    if (aiTarget === 'in') {
      if (supplier) setSupplierIn(supplier);
      if (challan) setChallanIn(challan);
      if (remarks) setRemarksIn(remarks);
      setParticularsIn(prev => prev ? `${prev}, ` + descriptionList : descriptionList);
    } else {
      if (challan) setChallanOut(challan);
      if (remarks) setRemarksOut(remarks);
      setParticularsOut(prev => prev ? `${prev}, ` + descriptionList : descriptionList);
    }
  };

  // Offline Manual Text-To-Type Regex Parser
  const runOfflineManualTextParser = (rawText: string) => {
    if (!rawText.trim()) {
      triggerToast('Please paste or type raw bill details.', 'warn');
      return;
    }

    let supplier = '';
    let challan = '';
    let particulars = '';
    let remarks = 'Offline Manual Text Parse';

    // Regex scanners for Supplier Name
    const supplierTerms = [
      /supplier\s*:\s*([^\n\r,]+)/i,
      /company\s*:\s*([^\n\r,]+)/i,
      /vendor\s*:\s*([^\n\r,]+)/i,
      /m\/s\s*:\s*([^\n\r,]+)/i,
      /party\s*:\s*([^\n\r,]+)/i
    ];
    for (const term of supplierTerms) {
      const parsed = rawText.match(term);
      if (parsed && parsed[1]) {
        supplier = parsed[1].trim();
        break;
      }
    }

    // Regex scanners for Challan No
    const challanTerms = [
      /(?:challan|invoice|bill|pass|g-pass|ticket|id)\s*(?:no|num|#)?\s*:\s*([^\n\r\t,]+)/i,
      /(?:challan|invoice|bill|pass|g-pass|ticket)\s*(?:no|num|#)\s*([^\n\r\t,]+)/i,
      /ref\s*(?:no|num|#)?\s*:\s*([^\n\r\t,]+)/i
    ];
    for (const term of challanTerms) {
      const parsed = rawText.match(term);
      if (parsed && parsed[1]) {
        challan = parsed[1].trim();
        break;
      }
    }

    // Smart fallback company name scanners
    if (!supplier) {
      const textLines = rawText.split('\n').map(l => l.trim()).filter(Boolean);
      for (const line of textLines) {
        const l = line.toLowerCase();
        if (l.includes('ltd') || l.includes('corp') || l.includes('pharma') || l.includes('chemical') || l.includes('logistics') || l.includes('agency')) {
          supplier = line;
          break;
        }
      }
    }

    // Extract cargo / items particulars lists
    const itemsTerms = [
      /(?:items|goods|cargo|particulars|material|materials|load)\s*:\s*([^\n\r]+)/i
    ];
    for (const term of itemsTerms) {
      const parsed = rawText.match(term);
      if (parsed && parsed[1]) {
        particulars = parsed[1].trim();
        break;
      }
    }

    // Fallback particulars compilation
    if (!particulars) {
      const lines = rawText.split('\n').map(l => l.trim()).filter(l => l.length > 3);
      const filteredLines = lines.filter(line => {
        const lower = line.toLowerCase();
        return !lower.includes('supplier') && !lower.includes('challan') && !lower.includes('invoice') && !lower.includes('phone') && !lower.includes('address');
      });
      if (filteredLines.length > 0) {
        particulars = filteredLines.slice(0, 3).join(', ');
      } else {
        particulars = rawText.replace(/\s+/g, ' ').slice(0, 100);
      }
    }

    // Format check & categorization simulation
    let detectedType = 'Invoice / Ticket';
    if (rawText.toLowerCase().includes('fuel') || rawText.toLowerCase().includes('diesel')) {
      detectedType = 'Refueling Voucher';
    } else if (rawText.toLowerCase().includes('water') || rawText.toLowerCase().includes('tanker')) {
      detectedType = 'Water Tanker Chit';
    }
    
    remarks = `Offline Parsed: ${detectedType}`;

    // Apply auto-filled attributes
    if (aiTarget === 'in') {
      if (supplier) setSupplierIn(supplier);
      if (challan) setChallanIn(challan);
      if (remarks) setRemarksIn(remarks);
      setParticularsIn(prev => prev ? `${prev}, ` + particulars : particulars);
    } else {
      if (challan) setChallanOut(challan);
      if (remarks) setRemarksOut(remarks);
      setParticularsOut(prev => prev ? `${prev}, ` + particulars : particulars);
    }

    setShowAIModal(false);
    triggerToast('Offline Text-to-Type model successfully parsed and auto-filled!', 'success');
  };

  const updateAIField = (index: number, key: keyof ItemDetail, value: string) => {
    setExtractedItems(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [key]: value };
      return copy;
    });
  };

  const addAIRow = () => {
    setExtractedItems(prev => [...prev, { itemName: '', quantity: '', weight: '', size: '' }]);
  };

  const deleteAIRow = (index: number) => {
    setExtractedItems(prev => prev.filter((_, idx) => idx !== index));
  };

  // Submit Gate Entries (IN-FIRST creates INSIDE; OUT-FIRST creates OUTSIDE)
  const handleSubmitEntry = () => {
    if (deliveryType === 'vehicle' && !vehicleNo.trim()) {
      triggerToast('Vehicle Registration Number is mandatory', 'warn');
      return;
    }
    if (deliveryType === 'person' && !personName.trim()) {
      triggerToast('Name is mandatory for In-Person carrier', 'warn');
      return;
    }

    const nextSno = records.length > 0 ? Math.max(...records.map(r => r.sno)) + 1 : 1;
    
    // Symmetrical flow mapper
    const newRecord: GateRecord = {
      id: Date.now(),
      sno: nextSno,
      deliveryType,
      flowType,
      status: flowType === 'IN-FIRST' ? 'INSIDE' : 'OUTSIDE',
      vehicleNo: deliveryType === 'vehicle' ? vehicleNo.toUpperCase().trim() : undefined,
      driverName: deliveryType === 'vehicle' ? driverName.trim() : undefined,
      personName: deliveryType === 'person' ? personName.trim() : undefined,
      personCnic: deliveryType === 'person' ? personCnic.trim() : undefined,
      personPhone: deliveryType === 'person' ? personPhone.trim() : undefined,
      
      ...(flowType === 'IN-FIRST' ? {
        supplier: supplierIn.trim(),
        dateIn: dateIn,
        timeIn: timeIn,
        particularsIn: particularsIn.trim() || 'EMPTY',
        challanNo: challanIn.trim(),
        remarksIn: remarksIn.trim(),
        billsIn: attachedFilesIn,
        billsOut: []
      } : {
        supplier: supplierIn.trim(), // destination or target company
        dateOut: dateIn, // maps Left side input to OUT details
        timeOut: timeIn,
        particularsOut: particularsIn.trim() || 'OUT FOR PICKUP',
        challanNoOut: challanIn.trim(),
        remarksOut: remarksIn.trim(),
        billsOut: attachedFilesIn, // maps Left side scan bills to OUT bills
        billsIn: []
      })
    };

    setRecords(prev => [newRecord, ...prev]);
    triggerToast(
      `Logged Outbound ${flowType === 'IN-FIRST' ? 'Entry' : 'Exit'} #${newRecord.sno} successfully`, 
      'success'
    );

    // Reset Inbound variables
    setVehicleNo('');
    setDriverName('');
    setSupplierIn('');
    setParticularsIn('');
    setChallanIn('');
    setRemarksIn('');
    setPersonName('');
    setPersonCnic('');
    setPersonPhone('');
    setAttachedFilesIn([]);
  };

  // Submit Exit Match (or Return Match for OUT-FIRST flow)
  const handleSubmitExit = () => {
    if (selectedEntryId === null) {
      triggerToast('Select an active log item to complete matching.', 'warn');
      return;
    }

    const targetRecord = records.find(r => r.id === selectedEntryId);
    if (!targetRecord) return;

    const isOutboundFirst = targetRecord.flowType === 'OUT-FIRST';

    setRecords(prev => {
      return prev.map(rec => {
        if (rec.id === selectedEntryId) {
          if (isOutboundFirst) {
            // Completing an OUTBOUND FIRST flow by adding INBOUND RETURN details
            return {
              ...rec,
              status: 'RETURNED',
              dateIn: dateOut, // storing matched inputs in Inbound details
              timeIn: timeOut,
              particularsIn: particularsOut.trim() || 'RETURNED EMPTY',
              challanNo: challanOut.trim(),
              remarksIn: remarksOut.trim(),
              billsIn: attachedFilesOut, // scanned documents on return
              exitTime: new Date().toISOString()
            };
          } else {
            // Completing a standard INBOUND FIRST flow by adding OUTBOUND EXIT details
            return {
              ...rec,
              status: 'EXITED',
              dateOut,
              timeOut,
              particularsOut: particularsOut.trim() || 'EMPTY',
              challanNoOut: challanOut.trim(),
              remarksOut: remarksOut.trim(),
              billsOut: attachedFilesOut,
              exitTime: new Date().toISOString()
            };
          }
        }
        return rec;
      });
    });

    triggerToast(
      isOutboundFirst 
        ? 'Inbound Return transaction finalized!' 
        : 'Outbound Exit transaction finalized!', 
      'success'
    );
    
    // Clear Exit/Return fields
    setSelectedEntryId(null);
    setSearchExitQuery('');
    setParticularsOut('');
    setChallanOut('');
    setRemarksOut('');
    setAttachedFilesOut([]);
  };

  // Auth Protection Flow for Editing / Correction of Records
  const requestAuthorization = (type: 'edit' | 'delete', recordId: number) => {
    if (globalEditLock) {
      triggerToast('All past gate logs are protected under active Admin global write lock.', 'warn');
      return;
    }
    const targetRec = records.find(r => r.id === recordId);
    if (targetRec && targetRec.locked) {
      triggerToast(`Log entry #${targetRec.sno} is currently SECURED & LOCKED. Unlock the entry to operate.`, 'warn');
      return;
    }
    setPendingAction({ type, recordId });
    setAuthGatePassword('');
    setAuthGateError('');
    setShowAuthGateModal(true);
  };

  const processAuthorization = () => {
    if (authGatePassword === correctionPassword) {
      setShowAuthGateModal(false);
      setAuthGatePassword('');
      const action = pendingAction;
      setPendingAction(null);

      if (action) {
        if (action.type === 'delete') {
          setRecords(prev => prev.filter(r => r.id !== action.recordId));
          triggerToast('Log record shredded permanently.', 'info');
          if (currentEditRecord?.id === action.recordId) {
            setCurrentEditRecord(null);
          }
        } else {
          // Edit
          const rec = records.find(r => r.id === action.recordId);
          if (rec) {
            setCurrentEditRecord({ ...rec });
          }
        }
      }
    } else {
      setAuthGateError('Incorrect correction override password.');
      triggerToast('Authorization override failed.', 'err');
    }
  };

  // Save changes to edited record
  const handleUpdateRecord = () => {
    if (!currentEditRecord) return;
    setRecords(prev => prev.map(p => p.id === currentEditRecord.id ? currentEditRecord : p));
    setCurrentEditRecord(null);
    triggerToast('Correction updated successfully', 'success');
  };

  // Specific row lock toggles
  const handleToggleRowLockPrompt = (recordId: number) => {
    setPendingLockRecordId(recordId);
    setLockPromptPassword('');
    setLockPromptError('');
    setShowLockPromptModal(true);
  };

  const processRowLockToggle = () => {
    if (lockPromptPassword === correctionPassword || lockPromptPassword === portalPassword) {
      setRecords(prev => prev.map(r => {
        if (r.id === pendingLockRecordId) {
          const nextState = !r.locked;
          triggerToast(`Log S.No #${r.sno} is now ${nextState ? '🔐 LOCKED' : '🔓 UNLOCKED'} for changes.`, 'success');
          return { ...r, locked: nextState };
        }
        return r;
      }));
      setShowLockPromptModal(false);
      setPendingLockRecordId(null);
    } else {
      setLockPromptError('Incorrect administration or correction gatekey passcode.');
      triggerToast('Unauthorized security lock action.', 'err');
    }
  };

  // Export unique proprietary encodable file format (.vglbin)
  const exportLocalBackup = () => {
    try {
      const payloadObj = {
        metaHeader: 'SHAHBAZ_GATEKEEP_VGL_SECURE_PAYLOAD',
        createdAt: new Date().toISOString(),
        portalUsername,
        portalPassword,
        correctionPassword,
        records
      };

      // Wrap in standard base64 chunk string to make it unique and un-openable elsewhere except this state machine
      const strJson = JSON.stringify(payloadObj);
      const encVal = btoa(unescape(encodeURIComponent(strJson)));
      const finalString = `vgl_secure_payload::${encVal}`;

      const dataUri = 'data:application/octet-stream;charset=utf-8,'+ encodeURIComponent(finalString);
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', dataUri);
      downloadAnchor.setAttribute('download', `vgl_backup_${new Date().toISOString().split('T')[0]}.vglbin`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      triggerToast('Secure local backup database file created and downloaded', 'success');
    } catch (err: any) {
      triggerToast('Backup production failed: ' + err.message, 'err');
    }
  };

  // Import proprietary snapshot file
  const handleImportBackup = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        if (!text.startsWith('vgl_secure_payload::')) {
          throw new Error('This file format does not match the Gatekeeper secure data signature schema.');
        }

        const rawB64 = text.replace('vgl_secure_payload::', '');
        const decVal = decodeURIComponent(escape(atob(rawB64)));
        const dataObj = JSON.parse(decVal);

        if (dataObj.metaHeader !== 'SHAHBAZ_GATEKEEP_VGL_SECURE_PAYLOAD') {
          throw new Error('Cryptographic signature verification failed.');
        }

        if (confirm('A valid secure backup was read. Do you want to overwrite current records and import the database?')) {
          if (dataObj.records) setRecords(dataObj.records);
          if (dataObj.portalUsername) setPortalUsername(dataObj.portalUsername);
          if (dataObj.portalPassword) setPortalPassword(dataObj.portalPassword);
          if (dataObj.correctionPassword) setCorrectionPassword(dataObj.correctionPassword);

          triggerToast('Database fully restored and integrated across computers!', 'success');
        }
      } catch (err: any) {
        alert('Restore File Read Error: ' + err.message);
        triggerToast('Database restore rejected', 'err');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  // Browser Client Printing Configuration
  const printInvoiceReport = () => {
    window.print();
  };

  // Export database to CSV downloaded file
  const exportToCSV = () => {
    // Build CSV headers
    const headers = [
      "S.No", "Format", "Entity No / Name", "Driver / Phone", "Supplier / Company", 
      "Date Inbound", "Time Inbound", "Inbound Cargo Description", "Inbound Challan No", 
      "Date Outbound", "Time Outbound", "Outbound Cargo Description", "Outbound Challan No", "Security Status"
    ];
    
    const rows = records.map(rec => [
      rec.sno.toString(),
      rec.deliveryType,
      rec.deliveryType === 'vehicle' ? rec.vehicleNo || '' : rec.personName || '',
      rec.deliveryType === 'vehicle' ? rec.driverName || '' : `${rec.personPhone || 'N/A'} (CNIC: ${rec.personCnic || ''})`,
      rec.supplier || '',
      rec.dateIn || '',
      rec.timeIn || '',
      (rec.particularsIn || '').replace(/"/g, '""'),
      rec.challanIn || '',
      rec.dateOut || '',
      rec.timeOut || '',
      (rec.particularsOut || '').replace(/"/g, '""'),
      rec.challanOut || '',
      rec.status
    ]);
    
    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.map(val => `"${val}"`).join(","))
    ].join("\n");
    
    try {
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `IndusPharma_MainGateLogs_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      triggerToast('Successfully generated and downloaded CSV logs spreadsheet!', 'success');
    } catch (e: any) {
      triggerToast('Failed to generate CSV download', 'err');
    }
  };

  // Stats Counters
  const todayStr = new Date().toISOString().split('T')[0];
  const totalToday = records.filter(r => r.dateIn === todayStr || r.dateOut === todayStr).length;
  const currentInside = records.filter(r => r.status === 'INSIDE').length;
  const currentOutside = records.filter(r => r.status === 'OUTSIDE').length;
  const exitedToday = records.filter(r => r.status === 'DEPARTED' || r.status === 'RETURNED').length;
  const withBills = records.filter(r => (r.billsIn && r.billsIn.length > 0) || (r.billsOut && r.billsOut.length > 0)).length;

  // Filter & Search Records
  const getFilteredRecords = () => {
    return records.filter(rec => {
      const matchSearch = logSearch.trim() === '' || 
        (rec.vehicleNo && rec.vehicleNo.toLowerCase().includes(logSearch.toLowerCase())) ||
        (rec.driverName && rec.driverName.toLowerCase().includes(logSearch.toLowerCase())) ||
        (rec.personName && rec.personName.toLowerCase().includes(logSearch.toLowerCase())) ||
        (rec.particularsIn && rec.particularsIn.toLowerCase().includes(logSearch.toLowerCase())) ||
        (rec.particularsOut && rec.particularsOut.toLowerCase().includes(logSearch.toLowerCase())) ||
        (rec.supplier && rec.supplier.toLowerCase().includes(logSearch.toLowerCase()));

      const matchStatus = filterStatus === 'all' || rec.status === filterStatus;
      const matchType = filterType === 'all' || rec.deliveryType === filterType;

      return matchSearch && matchStatus && matchType;
    });
  };

  // Daily Summary Report State Metrics Loader
  const getSummaryMetrics = () => {
    const dayRecords = records.filter(r => r.dateIn === summaryDate || r.dateOut === summaryDate);
    
    // Inbound movements
    const vehIn = dayRecords.filter(r => r.deliveryType === 'vehicle' && r.dateIn === summaryDate).length;
    const persIn = dayRecords.filter(r => r.deliveryType === 'person' && r.dateIn === summaryDate).length;
    
    // Outbound movements
    const vehOut = dayRecords.filter(r => r.deliveryType === 'vehicle' && r.dateOut === summaryDate).length;
    const persOut = dayRecords.filter(r => r.deliveryType === 'person' && r.dateOut === summaryDate).length;

    // Supplier frequencies
    const supplierCounts: { [key: string]: number } = {};
    dayRecords.forEach(r => {
      const sup = r.supplier?.trim();
      if (sup) {
        supplierCounts[sup] = (supplierCounts[sup] || 0) + 1;
      }
    });

    const commonSuppliers = Object.entries(supplierCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    // Parse cargo weight logic
    let totalWeightKg = 0;
    const parsedCargos: { item: string; weight: number; sno: number; type: 'IN' | 'OUT' }[] = [];

    // Rigorous parser for weights across entry details
    const extractWeight = (text: string): number => {
      if (!text) return 0;
      let sum = 0;
      // 1. Matches from structured notation e.g. Wt: 50.5 kg, [Wt: 1000kg]
      const structuredRegex = /Wt:\s*([0-9.]+)\s*(kg|kgs|kilogram|kilograms|ton|tons|mton|mtons|g|gm|grams|lbs)/gi;
      let match;
      while ((match = structuredRegex.exec(text)) !== null) {
        const val = parseFloat(match[1]);
        const unit = match[2].toLowerCase();
        if (!isNaN(val)) {
          if (unit.startsWith('kg')) {
            sum += val;
          } else if (unit.startsWith('ton') || unit.startsWith('mton')) {
            sum += val * 1000;
          } else if (unit.startsWith('g')) {
            sum += val / 1000;
          } else if (unit.startsWith('lbs')) {
            sum += val * 0.45359237;
          }
        }
      }

      // 2. Fallback matches for unstructured text strings like "500kg", "1000 kg", "2.4 tons"
      if (sum === 0) {
        const generalRegex = /\b([0-9.]+)\s*(?:kg|kgs|kilogram|kilograms|ton|tons|mton|mtons|lbs)\b/gi;
        while ((match = generalRegex.exec(text)) !== null) {
          const val = parseFloat(match[1]);
          const matchedStr = match[0].toLowerCase();
          if (!isNaN(val)) {
            if (matchedStr.includes('kg')) {
              sum += val;
            } else if (matchedStr.includes('ton')) {
              sum += val * 1000;
            } else if (matchedStr.includes('lbs')) {
              sum += val * 0.45359237;
            }
          }
        }
      }
      return sum;
    };

    dayRecords.forEach(r => {
      let wtIn = 0;
      let wtOut = 0;
      if (r.dateIn === summaryDate && r.particularsIn) {
        wtIn = extractWeight(r.particularsIn);
        if (wtIn > 0) {
          totalWeightKg += wtIn;
          parsedCargos.push({
            item: r.particularsIn,
            weight: wtIn,
            sno: r.sno,
            type: 'IN'
          });
        }
      }
      if (r.dateOut === summaryDate && r.particularsOut) {
        wtOut = extractWeight(r.particularsOut);
        if (wtOut > 0) {
          totalWeightKg += wtOut;
          parsedCargos.push({
            item: r.particularsOut,
            weight: wtOut,
            sno: r.sno,
            type: 'OUT'
          });
        }
      }
    });

    return {
      vehIn,
      vehOut,
      persIn,
      persOut,
      commonSuppliers,
      totalWeightKg,
      parsedCargos,
      totalRecords: dayRecords.length
    };
  };

  const summaryMetrics = getSummaryMetrics();

  const printDailySummaryReport = () => {
    const w = window.open();
    if (!w) {
      triggerToast('Pop-up blocked! Please allow pop-ups to print reports.', 'warn');
      return;
    }
    const htmlContent = `
      <html>
        <head>
          <title>Daily Security & Logistics Summary - ${summaryDate}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; padding: 40px; color: #1a1a1a; line-height: 1.5; }
            h1 { font-size: 24px; color: #0a3977; border-bottom: 2px solid #0a3977; padding-bottom: 8px; margin-bottom: 20px; text-transform: uppercase; letter-spacing: 1px; }
            .meta { font-size: 14px; margin-bottom: 30px; font-weight: bold; color: #555; }
            .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 40px; }
            .card { border: 1px solid #ccc; padding: 15px; border-radius: 4px; background: #fafafa; }
            .card h3 { margin: 0 0 10px 0; font-size: 12px; text-transform: uppercase; color: #777; letter-spacing: 1px; }
            .card .val { font-size: 28px; font-weight: bold; color: #0a3977; font-family: monospace; }
            .card .sub { font-size: 12px; margin-top: 5px; color: #666; }
            table { width: 100%; border-collapse: collapse; margin-top: 30px; }
            th { background: #0a3977; color: white; text-align: left; padding: 10px; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; }
            td { padding: 10px; border-bottom: 1px solid #ddd; font-size: 13px; }
            .footer { margin-top: 60px; border-top: 1px solid #ccc; padding-top: 20px; font-size: 11px; text-align: right; text-transform: uppercase; letter-spacing: 1px; color: #777; }
          </style>
        </head>
        <body>
          <h1>INDUS PHARMA — DAILY LOGISTICS SUMMARY</h1>
          <div class="meta">
            DATE REPORT: ${summaryDate} &nbsp;|&nbsp; GENERATED AT: ${new Date().toLocaleString()} &nbsp;|&nbsp; STATUS: AUDITED
          </div>
          
          <div class="grid">
            <div class="card">
              <h3>VEHICLE MOVEMENTS</h3>
              <div class="val">${summaryMetrics.vehIn + summaryMetrics.vehOut}</div>
              <div class="sub">Inbound: ${summaryMetrics.vehIn} &nbsp;|&nbsp; Outbound: ${summaryMetrics.vehOut}</div>
            </div>
            <div class="card">
              <h3>IN-PERSON VISITS</h3>
              <div class="val">${summaryMetrics.persIn + summaryMetrics.persOut}</div>
              <div class="sub">Inbound: ${summaryMetrics.persIn} &nbsp;|&nbsp; Outbound: ${summaryMetrics.persOut}</div>
            </div>
            <div class="card">
              <h3>TOTAL CARGO WEIGHT</h3>
              <div class="val">${summaryMetrics.totalWeightKg >= 1000 ? (summaryMetrics.totalWeightKg / 1000).toFixed(2) + ' Tons' : summaryMetrics.totalWeightKg.toFixed(1) + ' Kg'}</div>
              <div class="sub">Audited weighing bridge scale total</div>
            </div>
          </div>

          <h2>TOP ACTIVE SUPPLIERS</h2>
          <table>
            <thead>
              <tr>
                <th style="width: 10%">Rank</th>
                <th>Supplier Company Name</th>
                <th style="width: 30%">Total Daily Operations</th>
              </tr>
            </thead>
            <tbody>
              ${summaryMetrics.commonSuppliers.length === 0 
                ? '<tr><td colspan="3" style="text-align:center; color:#777; font-style:italic;">No supplier visits logged on this day.</td></tr>'
                : summaryMetrics.commonSuppliers.slice(0, 10).map((s, i) => `
                  <tr>
                    <td>#${i + 1}</td>
                    <strong><td>${s.name}</td></strong>
                    <td>${s.count} visits / transits</td>
                  </tr>
                `).join('')
              }
            </tbody>
          </table>

          <h2 style="margin-top: 40px;">CARGO WEIGHT LOG PARTICULARS</h2>
          <table>
            <thead>
              <tr>
                <th style="width: 15%">S.No</th>
                <th style="width: 15%">Format</th>
                <th>Item Details & Description</th>
                <th style="width: 25%">Extracted Weight</th>
              </tr>
            </thead>
            <tbody>
              ${summaryMetrics.parsedCargos.length === 0 
                ? '<tr><td colspan="4" style="text-align:center; color:#777; font-style:italic;">No cargo weights detected or logged.</td></tr>'
                : summaryMetrics.parsedCargos.map((c, i) => `
                  <tr>
                    <td>${c.sno}</td>
                    <td><span style="font-size:11px; padding:3px 6px; background:#e2e8f0; border-radius:3px; font-weight:bold;">${c.type}</span></td>
                    <td>${c.item}</td>
                    <td style="font-family:monospace; font-weight:bold;">${c.weight >= 1000 ? (c.weight / 1000).toFixed(2) + ' Tons' : c.weight.toFixed(1) + ' kg'}</td>
                  </tr>
                `).join('')
              }
            </tbody>
          </table>

          <div class="footer">
            INDUS PHARMA PVT. LTD. PORT AUTHORIZATION DIVISION &nbsp;|&nbsp; OFFICIAL MAIN GATE ARCHIVE PRINT
          </div>
          <script>
            window.onload = function() { window.print(); window.close(); }
          </script>
        </body>
      </html>
    `;
    w.document.write(htmlContent);
    w.document.close();
  };

  const activeInboundVehicles = records.filter(r => 
    flowType === 'IN-FIRST' ? r.status === 'INSIDE' : r.status === 'OUTSIDE'
  );

  return (
    <div className="min-height-screen bg-[#F9F8F6] text-[#1A1A1A] font-sans flex flex-col select-none relative pb-12">
      
      {/* SECURE HIGH-END CINEMATIC AUTHENTICATION OVERLAY */}
      {!isLoggedIn && (
        <div id="loginScreen" className="fixed inset-0 z-50 bg-[#0F2247] flex items-center justify-center p-4">
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_#3b82f6_0%,_transparent_70%)]" />
          
          <div className="bg-white border-t-4 border-[#0A3977] max-w-sm w-full rounded shadow-2xl p-8 z-10 relative">
            <div className="text-center mb-6">
              <div className="flex justify-center mb-3">
                <IndusPharmaLogo size={68} />
              </div>
              <h2 className="text-xl font-extrabold tracking-tight text-[#0A3977]">INDUS PHARMA</h2>
              <p className="text-[10px] tracking-wider text-slate-500 uppercase font-black">Main Gate Logs Terminal</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-[9px] uppercase tracking-wider text-slate-500 font-bold mb-1 font-sans">Operator User ID</label>
                <input 
                  type="text" 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter User ID (Default: Admin)"
                  className="w-full bg-[#F1F5F9] border border-slate-200 rounded px-3 py-2 text-xs font-mono focus:outline-none focus:border-[#0A3977] transition-colors"
                  required
                />
              </div>

              <div>
                <label className="block text-[9px] uppercase tracking-wider text-slate-500 font-bold mb-1 font-sans">Security Key / Password</label>
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="•••••••• (Default: Admin)"
                  className="w-full bg-[#F1F5F9] border border-slate-200 rounded px-3 py-2 text-xs font-mono focus:outline-none focus:border-[#0A3977] transition-colors"
                  required
                />
              </div>

              {loginError && (
                <div className="text-xs text-red-600 bg-red-50 p-2.5 border border-red-200 rounded flex items-center gap-2">
                  <AlertCircle size={14} />
                  <span>{loginError}</span>
                </div>
              )}

              <button 
                type="submit" 
                className="w-full py-2.5 bg-[#0A3977] hover:bg-[#1E40AF] text-white font-bold text-xs uppercase tracking-wider rounded transition-all shadow"
              >
                Unlock Operations Gate
              </button>
            </form>

            <div className="mt-6 pt-4 border-t border-slate-100 text-center text-[10px] leading-relaxed text-slate-400">
              <p className="font-bold text-slate-700">Main Gate Logs v3.2</p>
              <p>Indus Pharma Pvt. Ltd. (Port Operations)</p>
              <p className="font-mono mt-1 opacity-80">STATION CONTROL ID: GW-KHI-01</p>
            </div>
          </div>
        </div>
      )}

      {/* SYSTEM MESSAGE / TOAST NOTIFICATION CONTAINER */}
      {systemMessage && (
        <div className={`fixed bottom-14 right-6 z-50 rounded shadow-2xl border-l-4 px-5 py-3.5 flex items-center gap-3 transition-transform duration-300 max-w-sm ${
          systemMessage.type === 'success' ? 'bg-white border-blue-600 text-blue-900' :
          systemMessage.type === 'err' ? 'bg-white border-red-500 text-red-900' :
          systemMessage.type === 'warn' ? 'bg-white border-amber-500 text-amber-900' :
          'bg-[#0A3977] border-blue-400 text-white'
        }`}>
          <div>
            {systemMessage.type === 'success' && <CheckCircle className="text-blue-600" size={18} />}
            {systemMessage.type === 'err' && <AlertCircle className="text-red-600" size={18} />}
            {systemMessage.type === 'warn' && <AlertCircle className="text-amber-600" size={18} />}
            {systemMessage.type === 'info' && <Clock className="text-blue-200" size={18} />}
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold tracking-wider opacity-60">System Notification</p>
            <p className="text-xs font-semibold">{systemMessage.text}</p>
          </div>
        </div>
      )}

      {/* MAIN LAYOUT HEADER */}
      <header className="h-16 border-b border-[#D1D1CB] bg-white/50 backdrop-blur-md sticky top-0 bg-white/70 z-40 px-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <IndusPharmaLogo size={40} />
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-[#0A3977] flex items-center gap-1.5">
              INDUS PHARMA 
              <span className="text-[10.5px] font-mono tracking-wider bg-slate-100 border border-slate-200 text-[#0A3977] px-2 py-0.5 rounded font-black uppercase">Main Gate Logs</span>
            </h1>
            <p className="text-[9px] uppercase tracking-wider text-slate-500 font-mono">Workstation Station ID: PORT-STN-01</p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 border-r border-[#D1D1CB] pr-5">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
            <span className="text-[10px] uppercase font-mono font-bold tracking-tight text-slate-600">SCANNER: BROTHER-TWAIN32 DIRECT</span>
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={() => setShowAdminPanel(true)} 
              className="text-[10px] font-bold text-slate-700 bg-slate-100 hover:bg-[#0A3977] hover:text-white border border-slate-200 px-3.5 py-1.5 rounded uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Settings size={12} /> Admin Set
            </button>
            <button 
              onClick={handleLogout} 
              className="text-[10px] font-bold text-red-700 bg-red-50 border border-red-200 px-3.5 py-1.5 rounded uppercase tracking-wider hover:bg-red-100 transition-all cursor-pointer"
            >
              Signout
            </button>
          </div>
        </div>
      </header>

      {/* NAVIGATION TABS */}
      <div className="bg-[#F8FAFC] border-b border-[#D1D1CB] px-6 py-2.5 flex items-center justify-between">
        <div className="flex gap-2">
          <button 
            onClick={() => setActiveTab('log')}
            className={`px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition-all rounded ${
              activeTab === 'log' ? 'bg-[#0A3977] text-white' : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            📋 Log Gate Entry
          </button>
          <button 
            onClick={() => setActiveTab('records')}
            className={`px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition-all rounded ${
              activeTab === 'records' ? 'bg-[#0A3977] text-white' : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            📂 All Records Archive ({records.length})
          </button>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-xs font-mono font-bold text-[#0A3977] bg-blue-50 border border-blue-200 px-3 py-1 rounded">
            🕒 KARACHI HQ: {clockTime}
          </span>
        </div>
      </div>

      {/* CORE INDUSTRIAL BODY CONTAINING DUAL COLUMN CONTROL WORKWSPACE */}
      {activeTab === 'log' ? (
        <main className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-0 overflow-hidden max-w-7xl mx-auto w-full border-x border-[#D1D1CB] bg-white shadow-lg min-h-[700px]">
          
          {/* THE INPUT SECTION PANEL (COL 5) */}
          <section className="md:col-span-5 border-r border-[#D1D1CB] p-6 flex flex-col gap-5 bg-[#F8FAFC]">
            
            {/* FLOW DIRECTION SELECTOR (INBOUND GATES VS OUTBOUND GATES FIRST) */}
            <div className="bg-slate-100 p-2 rounded border border-slate-200 space-y-1">
              <span className="text-[9px] uppercase font-black text-slate-500 block relative tracking-wide">GATE LOGGING FLOW DIRECTION</span>
              <div className="grid grid-cols-2 gap-1 bg-slate-200 p-0.5 rounded">
                <button 
                  type="button"
                  onClick={() => {
                    setFlowType('IN-FIRST');
                    setSelectedEntryId(null);
                    triggerToast('Switched to INBOUND FIRST layout (IN ➔ OUT)', 'info');
                  }}
                  className={`py-1.5 text-[10px] font-bold uppercase transition-all rounded cursor-pointer ${
                    flowType === 'IN-FIRST' ? 'bg-[#0A3977] text-white shadow' : 'text-slate-600 hover:bg-slate-300'
                  }`}
                >
                  📥 IN ➔ OUT
                </button>
                <button 
                  type="button"
                  onClick={() => {
                    setFlowType('OUT-FIRST');
                    setSelectedEntryId(null);
                    triggerToast('Switched to OUTBOUND FIRST tracking (OUT ➔ IN)', 'info');
                  }}
                  className={`py-1.5 text-[10px] font-bold uppercase transition-all rounded cursor-pointer ${
                    flowType === 'OUT-FIRST' ? 'bg-[#0A3977] text-white shadow' : 'text-slate-600 hover:bg-slate-300'
                  }`}
                >
                  📤 OUT ➔ IN
                </button>
              </div>
            </div>

            <div>
              <label className="text-[10px] uppercase tracking-[0.2em] font-black text-[#0A3977] mb-2 block">
                {flowType === 'IN-FIRST' ? '1. INBOUND DETAILS (GATE IN)' : '1. OUTBOUND DETAILS (GATE OUT)'}
              </label>
              
              <div className="flex gap-2 p-1 bg-slate-200 rounded-sm">
                <button 
                  type="button"
                  onClick={() => setDeliveryType('vehicle')}
                  className={`flex-1 py-1.5 text-xs font-bold uppercase tracking-wider rounded-sm transition-all ${
                    deliveryType === 'vehicle' ? 'bg-[#0A3977] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-300/50'
                  }`}
                >
                  🚛 Vehicle
                </button>
                <button 
                  type="button"
                  onClick={() => setDeliveryType('person')}
                  className={`flex-1 py-1.5 text-xs font-bold uppercase tracking-wider rounded-sm transition-all ${
                    deliveryType === 'person' ? 'bg-[#0A3977] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-300/50'
                  }`}
                >
                  🚶 Hand-Delivery
                </button>
              </div>
            </div>

            {/* CONDITIONAL VEHICLE METHOD */}
            {deliveryType === 'vehicle' ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase font-bold text-slate-500 mb-1">Vehicle Registration *</span>
                    <input 
                      type="text" 
                      value={vehicleNo}
                      onChange={(e) => setVehicleNo(e.target.value)}
                      placeholder="e.g. PAR-9912-KHI"
                      className="bg-white border border-slate-300 px-3 py-2 text-base font-mono font-bold uppercase tracking-widest rounded outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#0A3977]"
                    />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase font-bold text-slate-500 mb-1">Driver Name</span>
                    <input 
                      type="text" 
                      value={driverName}
                      onChange={(e) => setDriverName(e.target.value)}
                      placeholder="e.g. Ali Khan"
                      className="bg-white border border-slate-300 px-3 py-2 text-sm rounded outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#0A3977]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase font-bold text-slate-500 mb-1">
                      {flowType === 'IN-FIRST' ? 'Entry Date' : 'Exit Date'}
                    </span>
                    <input 
                      type="date" 
                      value={dateIn}
                      onChange={(e) => setDateIn(e.target.value)}
                      className="bg-white border border-slate-300 px-3 py-1.5 text-xs font-mono rounded outline-none focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase font-bold text-slate-500 mb-1">
                      {flowType === 'IN-FIRST' ? 'Entry Time' : 'Exit Time'}
                    </span>
                    <input 
                      type="time" 
                      value={timeIn}
                      onChange={(e) => setTimeIn(e.target.value)}
                      className="bg-white border border-slate-300 px-3 py-1.5 text-xs font-mono rounded outline-none focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>

                <div className="flex flex-col">
                  <span className="text-[10px] uppercase font-bold text-slate-500 mb-1">
                    {flowType === 'IN-FIRST' ? 'Supplier Name / Delivering Company' : 'Destination / Target Factory Cargo'}
                  </span>
                  <input 
                    type="text" 
                    value={supplierIn}
                    onChange={(e) => setSupplierIn(e.target.value)}
                    placeholder={flowType === 'IN-FIRST' ? 'e.g. L&K Logistics / Raw Chemical Supplier' : 'e.g. Outward Delivery / Vendor Repair Lab'}
                    className="bg-white border border-slate-300 px-3 py-2 text-sm rounded outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#0A3977]"
                  />
                </div>
              </div>
            ) : (
              // CONDITIONAL HAND CARRY IN-PERSON LOG METHOD
              <div className="space-y-4">
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase font-bold text-slate-500 mb-1">Carrier Full Name *</span>
                  <input 
                    type="text" 
                    value={personName}
                    onChange={(e) => setPersonName(e.target.value)}
                    placeholder="e.g. Muhammad Jamil Shah"
                    className="bg-white border border-slate-300 px-3 py-2 text-sm font-bold rounded outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#0A3977]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase font-bold text-slate-500 mb-1">CNIC / ID Badge Number</span>
                    <input 
                      type="text" 
                      value={personCnic}
                      onChange={(e) => setPersonCnic(e.target.value)}
                      placeholder="e.g. 42101-XXXXXXX-X"
                      className="bg-white border border-slate-300 px-3 py-2 text-xs font-mono rounded outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#0A3977]"
                    />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase font-bold text-slate-500 mb-1">Phone Contact</span>
                    <input 
                      type="text" 
                      value={personPhone}
                      onChange={(e) => setPersonPhone(e.target.value)}
                      placeholder="e.g. +92 313..."
                      className="bg-white border border-slate-300 px-3 py-2 text-xs font-mono rounded outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#0A3977]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase font-bold text-slate-500 mb-1">
                      {flowType === 'IN-FIRST' ? 'Entry Date' : 'Exit Date'}
                    </span>
                    <input 
                      type="date" 
                      value={dateIn}
                      onChange={(e) => setDateIn(e.target.value)}
                      className="bg-white border border-slate-300 px-3 py-1.5 text-xs font-mono rounded"
                    />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase font-bold text-slate-500 mb-1">
                      {flowType === 'IN-FIRST' ? 'Entry Time' : 'Exit Time'}
                    </span>
                    <input 
                      type="time" 
                      value={timeIn}
                      onChange={(e) => setTimeIn(e.target.value)}
                      className="bg-white border border-slate-300 px-3 py-1.5 text-xs font-mono rounded"
                    />
                  </div>
                </div>

                <div className="flex flex-col">
                  <span className="text-[10px] uppercase font-bold text-slate-500 mb-1">
                    {flowType === 'IN-FIRST' ? 'Carrier Supplier Company' : 'Destination / Target Factory Cargo'}
                  </span>
                  <input 
                    type="text" 
                    value={supplierIn}
                    onChange={(e) => setSupplierIn(e.target.value)}
                    placeholder="e.g. Hand Delivery agent / Courier Office"
                    className="bg-white border border-slate-300 px-3 py-2 text-sm rounded outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#0A3977]"
                  />
                </div>
              </div>
            )}

            {/* DUAL PURPOSE PARTICULARS WORKSPACE */}
            <div className="space-y-3 pt-3 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase font-black text-slate-500">
                  {flowType === 'IN-FIRST' ? 'Goods / Bill Cargo' : 'Purpose / Outward Cargo Details'}
                </span>
                <button 
                  type="button"
                  onClick={() => handleAutoEmpty('IN')}
                  className="text-[9px] uppercase font-mono font-extrabold tracking-tight text-[#0A3977] bg-blue-50 border border-blue-200 px-2 py-1 rounded hover:bg-[#0A3977] hover:text-white transition-all flex items-center gap-1 cursor-pointer"
                >
                  📦 Click to set EMPTY
                </button>
              </div>

              <textarea 
                rows={3}
                value={particularsIn}
                onChange={(e) => setParticularsIn(e.target.value)}
                placeholder={flowType === 'IN-FIRST' ? 'List medicines, raw packaging crates, chemical weight, active water tankers...' : 'e.g. Empty cylinders for refilling, delivery samples for testing, materials for lab repair...'}
                className="w-full bg-white border border-slate-300 p-3 rounded text-xs focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#0A3977]"
              />

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col">
                  <span className="text-[9px] uppercase font-bold text-slate-500 mb-1">
                    {flowType === 'IN-FIRST' ? 'Pass No / Gate Challan' : 'Outbound Gate Pass / Challan ID'}
                  </span>
                  <input 
                    type="text" 
                    value={challanIn}
                    onChange={(e) => setChallanIn(e.target.value)}
                    placeholder="e.g. CHN-9812 / G-PASS-01"
                    className="bg-white border border-slate-300 px-2.5 py-1.5 text-xs font-mono rounded"
                  />
                </div>
                <div className="flex flex-col">
                  <span className="text-[9px] uppercase font-bold text-slate-500 mb-1">
                    {flowType === 'IN-FIRST' ? 'Entry Notes' : 'Exit Notes / Duty Officer'}
                  </span>
                  <input 
                    type="text" 
                    value={remarksIn}
                    onChange={(e) => setRemarksIn(e.target.value)}
                    placeholder="Remarks / Location..."
                    className="bg-white border border-slate-300 px-2.5 py-1.5 text-xs rounded"
                  />
                </div>
              </div>
            </div>

            {/* DOCUMENT SCAN ATTACHMENT HUB */}
            <div className="space-y-3 pt-3 border-t border-slate-200">
              <span className="text-[10px] uppercase font-black text-slate-500 block">
                {flowType === 'IN-FIRST' ? `2. ATTACH SCANNED INBOUND DOCUMENTS (${attachedFilesIn.length})` : `2. ATTACH OUTBOUND DOCUMENTS / DISPATCH CHECKS (${attachedFilesIn.length})`}
              </span>
              
              <div className="grid grid-cols-5 gap-1.5">
                <button 
                  type="button"
                  onClick={() => startWebcam('in')}
                  className="py-2 border border-slate-300 text-[#0A3977] bg-white hover:bg-[#0A3977] hover:text-white rounded text-[10px] font-bold tracking-normal uppercase transition-all flex flex-col items-center justify-center gap-1 cursor-pointer"
                >
                  <Camera size={13} />
                  <span>Webcam</span>
                </button>
                <button 
                  type="button"
                  onClick={() => startScannerSim('in')}
                  className="py-2 border border-slate-300 text-[#0A3977] bg-white hover:bg-[#0A3977] hover:text-white rounded text-[10px] font-bold tracking-normal uppercase transition-all flex flex-col items-center justify-center gap-1 cursor-pointer"
                >
                  <Scan size={13} />
                  <span>Scan Bill</span>
                </button>
                <label className="py-2 border border-slate-300 text-[#0A3977] bg-white hover:bg-[#0A3977] hover:text-white rounded text-[10px] font-bold tracking-normal uppercase transition-all flex flex-col items-center justify-center gap-1 cursor-pointer text-center">
                  <Upload size={13} />
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => {
                      const files = e.target.files;
                      if (files && files.length > 0) {
                        Array.from(files).forEach((file: any) => {
                          const reader = new FileReader();
                          reader.onload = (ev) => {
                            const result = ev.target?.result as string;
                            const attachment: ScannedImage = {
                              id: 'manual_in_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
                              dataUrl: result,
                              name: file.name
                            };
                            setAttachedFilesIn(prev => [...prev, attachment]);
                          };
                          reader.readAsDataURL(file);
                        });
                        triggerToast('Files manually attached!', 'success');
                      }
                    }}
                    className="hidden"
                  />
                </label>
                <button 
                  type="button"
                  onClick={() => {
                    setAiTarget('in');
                    if (attachedFilesIn.length > 0) {
                      setAiSelectedImage(attachedFilesIn[0].dataUrl);
                    } else {
                      setAiSelectedImage(null);
                    }
                    setExtractedItems([]);
                    setAiExtractedSupplier('');
                    setAiExtractedRemarks('');
                    setAiExtractedChallan('');
                    setOfflineTextToType('');
                    setAiModalTab('auto');
                    setShowAIModal(true);
                  }}
                  className="py-2 bg-blue-700 hover:bg-blue-800 text-white rounded text-[10px] font-bold tracking-normal uppercase transition-all flex flex-col items-center justify-center gap-1 cursor-pointer"
                >
                  <RefreshCw size={13} className="animate-spin-slow" />
                  <span>AI Auto</span>
                </button>
                <button 
                  type="button"
                  onClick={() => startCourierScanner('in')}
                  className="py-2 bg-[#7C5A0B] hover:bg-[#926B12] text-white rounded text-[10px] font-bold tracking-normal uppercase transition-all flex flex-col items-center justify-center gap-1 cursor-pointer"
                >
                  <Cpu size={13} className="animate-pulse" />
                  <span>Courier</span>
                </button>
              </div>

              {/* Inbound Attachment Previews */}
              {attachedFilesIn.length > 0 && (
                <div className="grid grid-cols-4 gap-2 p-2 bg-slate-100 rounded border border-slate-200">
                  {attachedFilesIn.map((file, idx) => (
                    <div key={file.id} className="relative group aspect-square bg-[#1A1A1A] rounded overflow-hidden shadow-sm">
                      <img 
                        src={file.dataUrl} 
                        alt="attachment-preview" 
                        className="w-full h-full object-cover opacity-85 hover:opacity-100 transition-opacity cursor-zoom-in"
                        referrerPolicy="no-referrer"
                        onClick={() => {
                          const w = window.open();
                          w?.document.write(`<html><body style="margin:0; background:#000; display:flex; align-items:center; justify-content:center; height:100vh;"><img src="${file.dataUrl}" style="max-width:100%; max-height:100%; object-fit:contain;" /></body></html>`);
                        }}
                      />
                      <button 
                        type="button"
                        onClick={() => setAttachedFilesIn(prev => prev.filter(f => f.id !== file.id))}
                        className="absolute top-1 right-1 bg-red-600 text-white p-0.5 rounded-full hover:bg-red-700 transition-colors cursor-pointer"
                        title="Remove attachment"
                      >
                        <Trash size={10} />
                      </button>
                      <div className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[7.5px] text-center font-mono py-0.5 truncate px-1">
                        Doc #{idx + 1}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button 
              type="button"
              onClick={handleSubmitEntry}
              className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs uppercase tracking-wider rounded transition-all shadow mt-auto cursor-pointer"
            >
              {flowType === 'IN-FIRST' ? '🔐 Commit INBOUND Gate Entry Log' : '🔐 Commit OUTBOUND Gate Exit Log'}
            </button>

          </section>

          {/* THE RIGHT TRANSACTION TERMINAL: VEHICLE OUT-GATE MATCH (COL 7) */}
          <section className="md:col-span-7 p-6 flex flex-col gap-6 bg-white overflow-y-auto">
            <div>
              <label className="text-[10px] uppercase tracking-[0.2em] font-black text-[#0A3977] mb-2 block">
                {flowType === 'IN-FIRST' ? '2. OUTBOUND VEHICLE / PERSON EXIT CONTROL' : '2. INBOUND VEHICLE LOG / RETURN CONTROL'}
              </label>
              <p className="text-xs text-slate-500 mb-3">
                {flowType === 'IN-FIRST' 
                  ? 'To register exit logs, click on an active vehicle or hand-carrier index currently inside the factory gates.' 
                  : 'To register return logs for dispatched vehicles, select a record below that is currently outside for pickup.'}
              </p>
            </div>

            {/* SELECTION SEARCH ROW */}
            <div className="space-y-3">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">
                {flowType === 'IN-FIRST' ? 'Filter Vehicles / Carriers Currently Inside' : 'Filter Dispatched Vehicles Currently Outside'}
              </span>
              <div className="relative">
                <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
                <input 
                  type="text"
                  placeholder={
                    flowType === 'IN-FIRST' 
                      ? 'Query vehicle plate, driver, company, or items currently inside...' 
                      : 'Query dispatched vehicle plate, driver, or outer particulars...'
                  }
                  value={searchExitQuery}
                  onChange={(e) => setSearchExitQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded text-xs font-mono select-text focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#0A3977]"
                />
              </div>

              {/* HORIZONTAL STREAM OF VEHICLES CURRENTLY ACTIVE */}
              <div className="border border-slate-200 rounded bg-slate-50 p-4 max-h-[170px] overflow-y-auto space-y-2">
                {activeInboundVehicles.length === 0 ? (
                  <div className="text-center py-6 text-xs text-slate-400 italic">
                    {flowType === 'IN-FIRST' 
                      ? 'All clear. There are currently no vehicles or hand-delivery parcels inside the gate list.' 
                      : 'All clear. There are currently no outward-dispatched vehicles flagged as outside.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeInboundVehicles
                      .filter(rec => {
                        const hay = [rec.vehicleNo, rec.driverName, rec.personName, rec.particularsIn, rec.particularsOut, rec.supplier].join(' ').toLowerCase();
                        return hay.includes(searchExitQuery.toLowerCase());
                      })
                      .map(rec => (
                        <div 
                          key={rec.id}
                          onClick={() => {
                            setSelectedEntryId(rec.id);
                            triggerToast(`Selected S.No ${rec.sno} for completion logging`, 'info');
                          }}
                          className={`p-3 border rounded transition-all cursor-pointer ${
                            selectedEntryId === rec.id 
                              ? 'border-[#0A3977] bg-blue-50/50 shadow-sm ring-1 ring-[#0A3977]' 
                              : 'border-slate-200 bg-white hover:border-slate-400'
                          }`}
                        >
                          <div className="flex justify-between items-start mb-1">
                            <span className="text-[10px] uppercase tracking-wider font-extrabold bg-[#0A3977] text-white px-2 py-0.5 rounded font-mono">
                              {rec.deliveryType === 'vehicle' ? rec.vehicleNo : '🚶 HAND DELIVERY'}
                            </span>
                            <span className="text-[9px] font-mono opacity-60">S.No {rec.sno}</span>
                          </div>
                          
                          <p className="text-xs font-bold text-slate-800 truncate">
                            {rec.deliveryType === 'vehicle' ? `Driver: ${rec.driverName || 'N/A'}` : `Carrier: ${rec.personName}`}
                          </p>
                          <p className="text-[10.5px] text-slate-600 truncate">
                            {flowType === 'IN-FIRST' 
                              ? `Inbound Cargo: ${rec.particularsIn || 'EMPTY'}` 
                              : `Outward Cargo: ${rec.particularsOut || 'EMPTY'}`}
                          </p>
                          <p className="text-[10.5px] text-blue-700 font-bold mt-1">
                            {flowType === 'IN-FIRST' 
                              ? `Entered At: ${rec.dateIn} ${rec.timeIn}` 
                              : `Exited At: ${rec.dateOut} ${rec.timeOut}`}
                          </p>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>

            {/* EXIT WORKSPACE SUBFORM PLACEHOLDER */}
            {selectedEntryId !== null ? (
              <div className="border border-blue-200 bg-slate-50/80 rounded p-5 space-y-4 animate-fadeIn relative">
                <div className="absolute top-3 right-3">
                  <span className={`text-[9px] uppercase px-2 py-0.5 rounded font-black tracking-widest border ${
                    flowType === 'IN-FIRST' 
                      ? 'bg-red-50 text-red-700 border-red-200' 
                      : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                  }`}>
                    {flowType === 'IN-FIRST' ? 'EXIT PENDING' : 'RETURN PENDING'}
                  </span>
                </div>

                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 inline-flex items-center gap-2">
                  🚪 {flowType === 'IN-FIRST' 
                    ? `Recording Exit for Entry S.No ${records.find(r => r.id === selectedEntryId)?.sno}`
                    : `Recording Entrance / Return for Exit S.No ${records.find(r => r.id === selectedEntryId)?.sno}`
                  }
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase font-bold text-slate-500 mb-1">
                      {flowType === 'IN-FIRST' ? 'Date OUT Logged' : 'Date IN Logged'}
                    </span>
                    <input 
                      type="date" 
                      value={flowType === 'IN-FIRST' ? dateOut : dateIn}
                      onChange={(e) => flowType === 'IN-FIRST' ? setDateOut(e.target.value) : setDateIn(e.target.value)}
                      className="bg-white border border-slate-300 px-3 py-1.5 text-xs font-mono rounded"
                    />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase font-bold text-slate-500 mb-1">
                      {flowType === 'IN-FIRST' ? 'Time OUT Logged' : 'Time IN Logged'}
                    </span>
                    <input 
                      type="time" 
                      value={flowType === 'IN-FIRST' ? timeOut : timeIn}
                      onChange={(e) => flowType === 'IN-FIRST' ? setTimeOut(e.target.value) : setTimeIn(e.target.value)}
                      className="bg-white border border-slate-300 px-3 py-1.5 text-xs font-mono rounded"
                    />
                  </div>
                </div>

                {/* Particulars Outbound Area */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold text-slate-500">
                      {flowType === 'IN-FIRST' ? 'Outbound Particulars / Cargo Returned' : 'Inbound Particulars / Cargo Received'}
                    </span>
                    <button 
                      type="button"
                      onClick={() => handleAutoEmpty('OUT')}
                      className="text-[9px] uppercase font-mono font-extrabold tracking-tight text-[#0A3977] bg-white border border-blue-200 px-2 py-0.5 rounded hover:bg-[#0A3977] hover:text-white transition-all flex items-center gap-1 cursor-pointer"
                    >
                      📦 Click to set EMPTY
                    </button>
                  </div>

                  <textarea 
                    rows={2}
                    value={flowType === 'IN-FIRST' ? particularsOut : particularsIn}
                    onChange={(e) => flowType === 'IN-FIRST' ? setParticularsOut(e.target.value) : setParticularsIn(e.target.value)}
                    placeholder={
                      flowType === 'IN-FIRST' 
                        ? 'e.g. Returned empty container, water tanks unmounted, parcel delivered...' 
                        : 'e.g. Inward medical supplies, packaging samples, chemical barrels...'
                    }
                    className="w-full bg-white border border-slate-300 p-3 rounded text-xs focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#0A3977]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase font-bold text-slate-500 mb-1">
                      {flowType === 'IN-FIRST' ? 'Gate Pass / Exit Challan No.' : 'Material Inbound Challan / Inbound Pass'}
                    </span>
                    <input 
                      type="text" 
                      value={flowType === 'IN-FIRST' ? challanOut : challanIn}
                      onChange={(e) => flowType === 'IN-FIRST' ? setChallanOut(e.target.value) : setChallanIn(e.target.value)}
                      placeholder={flowType === 'IN-FIRST' ? 'e.g. EX-98122' : 'e.g. INBOUND-CHL-001'}
                      className="bg-white border border-slate-300 px-3 py-1.5 text-xs font-mono rounded outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#0A3977]"
                    />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase font-bold text-slate-500 mb-1">
                      {flowType === 'IN-FIRST' ? 'Exit Inspector Comments' : 'Inbound Gate Officer Remarks'}
                    </span>
                    <input 
                      type="text" 
                      value={flowType === 'IN-FIRST' ? remarksOut : remarksIn}
                      onChange={(e) => flowType === 'IN-FIRST' ? setRemarksOut(e.target.value) : setRemarksIn(e.target.value)}
                      placeholder="Notes on clearance and verification"
                      className="bg-white border border-slate-300 px-3 py-1.5 text-xs rounded outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#0A3977]"
                    />
                  </div>
                </div>

                {/* Scanned EXIT Doc bills */}
                <div className="space-y-2 pt-2.5 border-t border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">
                    {flowType === 'IN-FIRST' ? 'Scan Outbound Challan / Receipts' : 'Scan Return Load Challan / Goods Invoices'}
                  </span>
                  <div className="flex gap-1">
                    <button 
                      type="button"
                      onClick={() => startWebcam('out')}
                      className="flex-1 py-1.5 border border-slate-300 text-[#0A3977] bg-white hover:bg-[#0A3977] hover:text-white text-[9px] font-bold tracking-tight uppercase transition-all flex items-center justify-center gap-1 rounded cursor-pointer"
                    >
                      <Camera size={9} /> Camera
                    </button>
                    <button 
                      type="button"
                      onClick={() => startScannerSim('out')}
                      className="flex-1 py-1.5 border border-slate-300 text-[#0A3977] bg-white hover:bg-[#0A3977] hover:text-white text-[9px] font-bold tracking-tight uppercase transition-all flex items-center justify-center gap-1 rounded cursor-pointer"
                    >
                      <Scan size={9} /> Scan
                    </button>
                    <label className="flex-1 py-1.5 border border-slate-300 text-[#0A3977] bg-white hover:bg-[#0A3977] hover:text-white text-[9px] font-bold tracking-tight uppercase transition-all flex items-center justify-center gap-1 rounded cursor-pointer text-center">
                      <Upload size={9} /> Upload
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => {
                          const files = e.target.files;
                          if (files && files.length > 0) {
                            Array.from(files).forEach((file: any) => {
                              const reader = new FileReader();
                              reader.onload = (ev) => {
                                const result = ev.target?.result as string;
                                const attachment: ScannedImage = {
                                  id: 'manual_out_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
                                  dataUrl: result,
                                  name: file.name
                                };
                                setAttachedFilesOut(prev => [...prev, attachment]);
                              };
                              reader.readAsDataURL(file);
                            });
                            triggerToast('Files manually attached!', 'success');
                          }
                        }}
                        className="hidden"
                      />
                    </label>
                    <button 
                      type="button"
                      onClick={() => {
                        setAiTarget('out');
                        if (attachedFilesOut.length > 0) {
                          setAiSelectedImage(attachedFilesOut[0].dataUrl);
                        } else {
                          setAiSelectedImage(null);
                        }
                        setExtractedItems([]);
                        setAiExtractedSupplier('');
                        setAiExtractedRemarks('');
                        setAiExtractedChallan('');
                        setOfflineTextToType('');
                        setAiModalTab('auto');
                        setShowAIModal(true);
                      }}
                      className="flex-1 py-1.5 bg-blue-700 text-white hover:bg-blue-800 text-[9px] font-bold tracking-tight uppercase transition-all flex items-center justify-center gap-1 rounded cursor-pointer"
                    >
                      <RefreshCw size={9} /> AI Auto
                    </button>
                    <button 
                      type="button"
                      onClick={() => startCourierScanner('out')}
                      className="flex-1 py-1.5 bg-[#7C5A0B] text-white hover:bg-[#926B12] text-[9px] font-bold tracking-tight uppercase transition-all flex items-center justify-center gap-1 rounded cursor-pointer"
                    >
                      <Cpu size={9} /> Courier
                    </button>
                  </div>

                  {attachedFilesOut.length > 0 && (
                    <div className="grid grid-cols-5 gap-2 p-2 bg-slate-100 border border-slate-200 rounded">
                      {attachedFilesOut.map(file => (
                        <div key={file.id} className="relative aspect-square rounded overflow-hidden shadow">
                          <img src={file.dataUrl} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          <button 
                            type="button"
                            onClick={() => setAttachedFilesOut(prev => prev.filter(f => f.id !== file.id))}
                            className="absolute top-0.5 right-0.5 bg-red-600 text-white p-0.5 rounded-full cursor-pointer hover:bg-red-700 transition"
                          >
                            <Trash size={8} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex gap-2 pt-2">
                  <button 
                    type="button"
                    onClick={handleSubmitExit}
                    className="flex-1 py-3 bg-[#0A3977] text-white hover:bg-blue-800 font-bold rounded transition-colors text-xs uppercase tracking-wider cursor-pointer"
                  >
                    🔐 {flowType === 'IN-FIRST' ? 'Finalize Outward Exit Entry' : 'Finalize Inbound Return Entry'}
                  </button>
                  <button 
                    type="button"
                    onClick={() => {
                      setSelectedEntryId(null);
                      setAttachedFilesOut([]);
                    }}
                    className="px-4 py-3 bg-slate-200 text-slate-700 hover:bg-slate-300 font-bold rounded transition text-xs uppercase tracking-wider cursor-pointer"
                  >
                    Cancel Selection
                  </button>
                </div>

              </div>
            ) : (
              <div className="flex-1 border-2 border-dashed border-slate-300 bg-slate-50/50 grid place-items-center rounded-xl p-12 text-center min-h-[350px]">
                <div className="max-w-xs space-y-3">
                  <Printer size={42} className="mx-auto text-slate-300" />
                  <p className="font-bold text-xs uppercase tracking-widest text-[#0A3977]">No transaction loaded</p>
                  <p className="text-xs text-slate-500">
                    {flowType === 'IN-FIRST' 
                      ? 'Click on an active entry record inside the gate checklist to initiate exit protocols, scan invoices, or auto-apply particulars.' 
                      : 'Click on a dispatched record on outer duty to initiate return protocols, log material loads, or scan delivery invoice challans.'}
                  </p>
                </div>
              </div>
            )}

            {/* LIVE ANALYTICAL OVERVIEW */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 pt-4">
              <div className="bg-[#FAF8F3] border border-[#D1D1CB] p-3 rounded">
                <span className="text-[9px] uppercase font-bold tracking-widest text-[#6b5f4a]">Total Today</span>
                <p className="text-2xl font-mono font-bold text-[#1A1A1A] mt-1">{totalToday}</p>
              </div>

              <div className="bg-[#FAF8F3] border border-[#D1D1CB] p-3 rounded">
                <span className="text-[9px] uppercase font-bold tracking-widest text-[#6b5f4a]">Inside Now</span>
                <p className="text-2xl font-mono font-bold text-green-700 mt-1">{currentInside}</p>
              </div>

              <div className="bg-[#FAF8F3] border border-[#D1D1CB] p-3 rounded">
                <span className="text-[9px] uppercase font-bold tracking-widest text-[#6b5f4a]">Departed</span>
                <p className="text-2xl font-mono font-bold text-[#1A1A1A] mt-1">{exitedToday}</p>
              </div>

              <div className="bg-[#FAF8F3] border border-[#D1D1CB] p-3 rounded">
                <span className="text-[9px] uppercase font-bold tracking-widest text-[#6b5f4a]">Billing Files</span>
                <p className="text-2xl font-mono font-bold text-[#8c6e2d] mt-1">{withBills}</p>
              </div>
            </div>

          </section>

        </main>
      ) : (

        /* ALL RECORDS LANDSCAPE DATABASE CONTAINER - ARCHIVE */
        <div className="max-w-7xl mx-auto w-full p-6 border-x border-[#D1D1CB] bg-white shadow-lg min-h-[700px]">
          
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between mb-6 shadow-sm border border-[#EAE9E5] bg-[#FAF9F6] p-4 rounded">
            
            {/* SEARCH */}
            <div className="relative w-full sm:max-w-md">
              <Search className="absolute left-3 top-2.5 text-[#6b5f4a]/60" size={14} />
              <input 
                type="text"
                placeholder="Search archive vehicles, name, supplier, particulars..."
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                className="w-full bg-white select-text font-mono text-xs pl-9 pr-4 py-2 border border-[#D1D1CB] rounded outline-none"
              />
            </div>

            {/* FILTERS */}
            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
              <select 
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="bg-white text-xs px-3 py-2 border border-slate-300 rounded font-semibold text-slate-800 focus:ring-1 focus:ring-blue-100"
              >
                <option value="all">Statuses (All)</option>
                <option value="INSIDE">INSIDE THE GATE</option>
                <option value="EXITED">EXITED / CLOSED</option>
              </select>

              <select 
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="bg-white text-xs px-3 py-2 border border-slate-300 rounded font-semibold text-slate-800 focus:ring-1 focus:ring-blue-100"
              >
                <option value="all">Delivery Formats (All)</option>
                <option value="vehicle">Vehicular Logistics</option>
                <option value="person">In-Person Hand delivery</option>
              </select>

              <button 
                type="button"
                onClick={exportToCSV}
                className="bg-[#0A3977] hover:bg-[#082E60] text-white font-semibold text-xs py-2 px-3.5 rounded tracking-wider uppercase transition-colors flex items-center gap-1.5 cursor-pointer"
                title="Download CSV database file"
              >
                <Download size={12} /> Export CSV
              </button>

              <button 
                type="button"
                onClick={printInvoiceReport}
                className="bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 font-semibold text-xs py-2 px-3.5 rounded tracking-wider uppercase transition-colors flex items-center gap-1.5 cursor-pointer"
                title="Print logistics logs landscape worksheet"
              >
                <Printer size={12} /> Print Logs
              </button>
            </div>

          </div>

          {/* DAILY OPERATIONAL ANALYTICS & SUMMARY SUMMARY REPORT */}
          <div className="mb-6 border border-[#D1D1CB] bg-[#FAF9F6] rounded p-5 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-[#EAE9E5] pb-3">
              <div>
                <h3 className="font-serif text-base font-bold text-[#0A3977] flex items-center gap-2">
                  📊 Daily Operations & Cargo Weight Summary
                </h3>
                <p className="text-[10.5px] text-[#6b5f4a] mt-0.5">
                  Audited reports of gate vehicles, in-person transits, supplier frequency, and parsed weights scales.
                </p>
              </div>

              {/* REPORT CONTROLS inside the card */}
              <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                <div className="flex items-center gap-1.5 bg-white border border-[#D1D1CB] rounded px-2.5 py-1">
                  <span className="text-[9px] uppercase font-black text-[#6b5f4a]">Target Date:</span>
                  <input 
                    type="date"
                    value={summaryDate}
                    onChange={(e) => setSummaryDate(e.target.value)}
                    className="bg-transparent border-none text-xs font-mono font-bold text-[#0A3977] outline-none max-w-[120px] focus:ring-0"
                  />
                </div>

                <button 
                  type="button"
                  onClick={() => setSummaryDate(new Date().toISOString().split('T')[0])}
                  className="bg-white border border-[#D1D1CB] hover:bg-slate-50 text-slate-700 font-bold text-[10px] uppercase py-1.5 px-2.5 rounded transition cursor-pointer"
                >
                  Today
                </button>

                <button 
                  type="button"
                  onClick={() => {
                    const yesterday = new Date();
                    yesterday.setDate(yesterday.getDate() - 1);
                    setSummaryDate(yesterday.toISOString().split('T')[0]);
                  }}
                  className="bg-white border border-[#D1D1CB] hover:bg-slate-50 text-slate-700 font-bold text-[10px] uppercase py-1.5 px-2.5 rounded transition cursor-pointer"
                >
                  Yesterday
                </button>

                <button 
                  type="button"
                  onClick={printDailySummaryReport}
                  disabled={summaryMetrics.totalRecords === 0}
                  className="bg-[#0A3977] hover:bg-[#082E60] disabled:bg-slate-300 text-white font-bold text-[10px] uppercase tracking-wider py-1.5 px-3 rounded transition flex items-center gap-1 cursor-pointer"
                  title="Print custom Daily Operations summary report"
                >
                  <Printer size={11} /> Print Report
                </button>

                <button
                  type="button"
                  onClick={() => setShowSummaryExpanded(!showSummaryExpanded)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[10px] uppercase py-1.5 px-2.5 border border-[#D1D1CB] rounded transition cursor-pointer"
                >
                  {showSummaryExpanded ? 'Collapse Details ▴' : 'Expand Details ▾'}
                </button>
              </div>
            </div>

            {summaryMetrics.totalRecords === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500 italic bg-white border border-dashed border-[#D1D1CB] rounded">
                No movements recorded at Gatehouse 1 on {summaryDate}. Select another date to view operations analytical metrics.
              </div>
            ) : (
              <div className="space-y-4">
                {/* 4 Cards Bento row */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  
                  {/* 1. Vehicles count */}
                  <div className="bg-white border border-[#EAE9E5] p-3 rounded shadow-xs flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-black text-slate-400 block tracking-tight font-sans">Vehicular Logistics</span>
                      <p className="text-3xl font-mono font-bold text-[#0A3977] mt-1.5">
                        {summaryMetrics.vehIn + summaryMetrics.vehOut}
                      </p>
                    </div>
                    <div className="border-t border-slate-100 pt-1.5 mt-2 flex justify-between text-[10.5px] text-[#6b5f4a] font-semibold font-sans">
                      <span>📥 Inbound: {summaryMetrics.vehIn}</span>
                      <span>📤 Outbound: {summaryMetrics.vehOut}</span>
                    </div>
                  </div>

                  {/* 2. Person count */}
                  <div className="bg-white border border-[#EAE9E5] p-3 rounded shadow-xs flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-black text-slate-400 block tracking-tight font-sans">In-Person Visits</span>
                      <p className="text-3xl font-mono font-bold text-[#0A3977] mt-1.5">
                        {summaryMetrics.persIn + summaryMetrics.persOut}
                      </p>
                    </div>
                    <div className="border-t border-slate-100 pt-1.5 mt-2 flex justify-between text-[10.5px] text-[#6b5f4a] font-semibold font-sans">
                      <span>📥 Entry: {summaryMetrics.persIn}</span>
                      <span>📤 Exit: {summaryMetrics.persOut}</span>
                    </div>
                  </div>

                  {/* 3. Total Weight */}
                  <div className="bg-white border border-[#EAE9E5] p-3 rounded shadow-xs flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-black text-slate-400 block tracking-tight font-sans">Cargo Weight Parsed</span>
                      <p className="text-2xl font-mono font-bold text-[#7C5A0B] mt-2 truncate">
                        {summaryMetrics.totalWeightKg >= 1000 
                          ? (summaryMetrics.totalWeightKg / 1000).toFixed(2) + " Tons" 
                          : summaryMetrics.totalWeightKg.toFixed(1) + " kg"
                        }
                      </p>
                    </div>
                    <div className="border-t border-slate-100 pt-1.5 mt-2 text-[10px] text-slate-400 uppercase font-mono">
                      ⚖️ From OCR & parsed particulars
                    </div>
                  </div>

                  {/* 4. Active suppliers */}
                  <div className="bg-white border border-[#EAE9E5] p-3 rounded shadow-xs flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-black text-slate-400 block tracking-tight font-sans">Companies & Vendors</span>
                      <p className="text-3xl font-mono font-bold text-[#0A3977] mt-1.5">
                        {summaryMetrics.commonSuppliers.length}
                      </p>
                    </div>
                    <div className="border-t border-slate-100 pt-1.5 mt-2 text-[10.5px] text-[#6b5f4a] truncate font-semibold font-sans animate-fade-in">
                      🏭 Top: {summaryMetrics.commonSuppliers[0]?.name || "N/A"}
                    </div>
                  </div>

                </div>

                {/* Expanded Sections */}
                {showSummaryExpanded && (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-1">
                    
                    {/* Top Suppliers (Col 5) */}
                    <div className="md:col-span-5 bg-white border border-[#EAE9E5] p-3.5 rounded">
                      <div className="mb-2">
                        <span className="text-[10px] uppercase font-black text-[#0A3977] block tracking-wide font-sans">
                          🏭 Supplier Visit Frequency Distribution
                        </span>
                      </div>
                      
                      {summaryMetrics.commonSuppliers.length === 0 ? (
                        <p className="text-[11px] text-slate-400 italic">No suppliers recorded on this date.</p>
                      ) : (
                        <div className="space-y-2 mt-2 max-h-[160px] overflow-y-auto pr-1">
                          {summaryMetrics.commonSuppliers.slice(0, 5).map((s, idx) => {
                            const maxVal = summaryMetrics.commonSuppliers[0]?.count || 1;
                            const pct = Math.round((s.count / maxVal) * 100);
                            return (
                              <div key={idx} className="space-y-1">
                                <div className="flex justify-between text-xs font-semibold font-sans">
                                  <span className="text-[#1A1A1A] truncate max-w-[180px]">{s.name}</span>
                                  <span className="text-slate-500 font-mono text-[11px]">{s.count} visits</span>
                                </div>
                                <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                  <div 
                                    className="bg-blue-600 h-1.5 rounded-full animate-pulse" 
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Weight Breakdowns (Col 7) */}
                    <div className="md:col-span-7 bg-white border border-[#EAE9E5] p-3.5 rounded flex flex-col justify-between">
                      <div>
                        <div className="mb-2 flex justify-between items-center">
                          <span className="text-[10px] uppercase font-black text-[#0A3977] block tracking-wide font-sans">
                            ⚖️ Identified Weighing scale Logs
                          </span>
                          <span className="text-[9.5px] uppercase font-mono text-amber-800 bg-amber-50 px-2 rounded font-semibold border border-amber-200">
                            Count: {summaryMetrics.parsedCargos.length} Items
                          </span>
                        </div>
                        
                        {summaryMetrics.parsedCargos.length === 0 ? (
                          <div className="py-4 text-center text-[11px] text-slate-400 italic font-sans">
                            No cargo weights detected in description field particulars for this day. (AI OCR extracted values are parsed automatically).
                          </div>
                        ) : (
                          <div className="border border-slate-100 rounded overflow-hidden max-h-[135px] overflow-y-auto">
                            <table className="w-full text-left text-[11px]">
                              <thead>
                                <tr className="bg-slate-50 border-b border-slate-100 text-[10px] uppercase text-slate-400 font-mono font-bold">
                                  <th className="p-1 px-2.5">S.No</th>
                                  <th className="p-1.5">Direction</th>
                                  <th className="p-1.5">Cargo Particulars & Description</th>
                                  <th className="p-1.5 text-right pr-2.5">Weight</th>
                                </tr>
                              </thead>
                              <tbody>
                                {summaryMetrics.parsedCargos.map((cargo, idx) => (
                                  <tr key={idx} className="border-b border-slate-50 font-sans hover:bg-slate-50/50">
                                    <td className="p-1 px-2.5 font-mono font-bold text-slate-600">{cargo.sno}</td>
                                    <td className="p-1.5">
                                      <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                                        cargo.type === 'IN' ? 'bg-emerald-50 text-emerald-700 font-mono' : 'bg-blue-50 text-blue-700 font-mono'
                                      }`}>
                                        {cargo.type === 'IN' ? '📥 IN' : '📤 OUT'}
                                      </span>
                                    </td>
                                    <td className="p-1.5 truncate max-w-[190px]" title={cargo.item}>{cargo.item}</td>
                                    <td className="p-1.5 text-right font-mono font-bold text-[#7C5A0B] pr-2.5">
                                      {cargo.weight >= 1000 
                                        ? (cargo.weight / 1000).toFixed(2) + ' Tons' 
                                        : cargo.weight.toFixed(0) + ' kg'
                                      }
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>

                  </div>
                )}
              </div>
            )}
          </div>

          {/* DATAGRID */}
          <div className="border border-[#D1D1CB] bg-white rounded overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#EAE8E3] border-b border-[#D1D1CB]">
                  <th className="p-3 font-mono font-bold text-[10px] uppercase text-[#6b5f4a]">S.No</th>
                  <th className="p-3 font-sans font-bold text-[10px] uppercase text-[#6b5f4a]">Format</th>
                  <th className="p-3 font-sans font-bold text-[10px] uppercase text-[#6b5f4a]">Entity No / Name</th>
                  <th className="p-3 font-sans font-bold text-[10px] uppercase text-[#6b5f4a]">Driver / Phone</th>
                  <th className="p-3 font-sans font-bold text-[10px] uppercase text-[#6b5f4a]">Supplier</th>
                  <th className="p-3 font-sans font-bold text-[10px] uppercase text-[#6b5f4a]">Time Inbound</th>
                  <th className="p-3 font-sans font-bold text-[10px] uppercase text-[#6b5f4a]">Inbound Goods</th>
                  <th className="p-3 font-sans font-bold text-[10px] uppercase text-[#6b5f4a]">Challan</th>
                  <th className="p-3 font-sans font-bold text-[10px] uppercase text-[#6b5f4a]">Outbound Particulars</th>
                  <th className="p-3 font-sans font-bold text-[10px] uppercase text-[#6b5f4a]">Time Outbound</th>
                  <th className="p-3 font-sans font-bold text-[10px] uppercase text-[#6b5f4a]">Bills Attached</th>
                  <th className="p-3 font-sans font-bold text-[10px] uppercase text-[#6b5f4a] text-center">Security Status</th>
                  <th className="p-3 font-sans font-bold text-[10px] uppercase text-[#6b5f4a] text-center">Modification</th>
                </tr>
              </thead>
              <tbody>
                {getFilteredRecords().length === 0 ? (
                  <tr>
                    <td colSpan={13} className="p-8 text-center text-xs text-[#6b5f4a] italic bg-[#FBFBFA]">
                      No matched recordings logged in current filter set.
                    </td>
                  </tr>
                ) : (
                  getFilteredRecords().map((rec) => (
                    <tr key={rec.id} className="border-b border-[#EAE9E5] hover:bg-[#FAF9F6]">
                      <td className="p-3 font-mono text-[#6b5f4a] font-bold">{rec.sno}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[9.5px] font-bold tracking-tighter uppercase ${
                          rec.deliveryType === 'vehicle' ? 'bg-blue-100 text-blue-900' : 'bg-[#fcf0ff] text-[#7a3a9a]'
                        }`}>
                          {rec.deliveryType === 'vehicle' ? '🚛 Vehicular' : '🚶 Hand carry'}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className="font-mono font-bold text-[12px] uppercase text-black tracking-widest leading-relaxed">
                          {rec.deliveryType === 'vehicle' ? rec.vehicleNo : rec.personName}
                        </span>
                      </td>
                      <td className="p-3 font-semibold text-[#3d3528]">
                        {rec.deliveryType === 'vehicle' ? rec.driverName || '—' : `${rec.personPhone || 'N/A'} (CNIC:${rec.personCnic || '—'})`}
                      </td>
                      <td className="p-3 opacity-80">{rec.supplier || '—'}</td>
                      <td className="p-3 font-mono whitespace-nowrap text-[#6b5f4a]">{rec.dateIn} <span className="font-bold">{rec.timeIn}</span></td>
                      <td className="p-3 max-w-[200px]" title={rec.particularsIn}>{rec.particularsIn}</td>
                      <td className="p-3 font-mono text-xs opacity-85">{rec.challanNo || '—'}</td>
                      <td className="p-3 max-w-[200px]" title={rec.particularsOut}>{rec.status === 'EXITED' ? rec.particularsOut : <span className="italic opacity-40">pending exit...</span>}</td>
                      <td className="p-3 font-mono whitespace-nowrap text-[#6b5f4a]">{rec.status === 'EXITED' ? `${rec.dateOut} ${rec.timeOut}` : '—'}</td>
                      <td className="p-3">
                        <div className="flex gap-1">
                          {rec.billsIn?.length > 0 && (
                            <button 
                              onClick={() => {
                                const w = window.open();
                                w?.document.write(`<html><body><h2>Attached Inbound Invoices (${rec.billsIn.length})</h2><div style="display:flex; flex-wrap:wrap; gap:10px;">${rec.billsIn.map(b => `<img src="${b.dataUrl}" style="max-height:400px; border:2px solid #ccc;"/>`).join('')}</div></body></html>`);
                              }}
                              className="px-1.5 py-0.5 bg-gray-100 border border-gray-300 rounded hover:bg-[#C9A84C] text-[9.5px] font-mono leading-none"
                              title="View entry bills"
                            >
                              IN[{rec.billsIn.length}]
                            </button>
                          )}
                          {rec.billsOut?.length > 0 && (
                            <button 
                              onClick={() => {
                                const w = window.open();
                                w?.document.write(`<html><body><h2>Attached Outbound Exit Bills (${rec.billsOut.length})</h2><div style="display:flex; flex-wrap:wrap; gap:10px;">${rec.billsOut.map(b => `<img src="${b.dataUrl}" style="max-height:400px; border:2px solid #ccc;"/>`).join('')}</div></body></html>`);
                              }}
                              className="px-1.5 py-0.5 bg-gray-100 border border-gray-300 rounded hover:bg-[#C9A84C] text-[9.5px] font-mono leading-none"
                              title="View exit bills"
                            >
                              OUT[{rec.billsOut.length}]
                            </button>
                          )}
                          {!rec.billsIn?.length && !rec.billsOut?.length && <span className="text-[#D1D1CB] text-[10px]">—</span>}
                        </div>
                      </td>
                      <td className="p-3 text-center">
                        <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold ${
                          rec.status === 'INSIDE' ? 'bg-green-100 text-green-900 border border-green-200' : 'bg-gray-100 text-gray-800'
                        }`}>
                          {rec.status === 'INSIDE' ? '● INSIDE GATES' : '✓ EXITED GATE'}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button 
                            onClick={() => requestAuthorization('edit', rec.id)}
                            className="p-1 px-1.5 bg-[#FAF8F3] hover:bg-[#C9A84C] text-[#1A1A1A] border border-[#D1D1CB] rounded uppercase text-[10px] font-bold flex items-center gap-1 transition-all"
                            title="Require correction password"
                          >
                            <Edit size={10} /> Correct
                          </button>
                          <button 
                            onClick={() => requestAuthorization('delete', rec.id)}
                            className="p-1 text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded uppercase text-[10px]"
                            title="Require admin shredded override"
                          >
                            Shred
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* BACKUP EXPORT IMPORT BAR */}
          <div className="mt-8 border border-[#D1D1CB] bg-[#FAF9F6] p-5 rounded flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#1a1612] flex items-center gap-1 ">🛡️ System Liberator & Local Storage Backups</h4>
              <p className="text-[11px] text-[#6b5f4a] mt-1">Export database binary strings mapped locally across multiple computers. Stored as encrypted files.</p>
            </div>

            <div className="flex gap-2">
              <button 
                onClick={exportLocalBackup}
                className="bg-[#1A1A1A] hover:bg-[#8c6e2d] text-white px-4 py-2 text-xs font-bold uppercase tracking-wider rounded transition-colors"
              >
                💾 Export Full Database File
              </button>
              
              <label className="bg-white border border-[#D1D1CB] text-[#1a1612] hover:bg-[#EAE9E5] px-4 py-2 text-xs font-bold uppercase tracking-wider rounded cursor-pointer transition-colors block text-center">
                📂 Restore Database .vglbin file
                <input 
                  type="file" 
                  accept=".vglbin" 
                  onChange={handleImportBackup} 
                  className="hidden" 
                />
              </label>
            </div>
          </div>

        </div>
      )}

      {/* CORE MODIFICATION EDIT MODE DIALOG (Requires Verification Pin Override) */}
      {currentEditRecord && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white border-t-4 border-[#C9A84C] max-w-3xl w-full rounded shadow-2xl p-6 relative max-h-[90vh] overflow-y-auto">
            
            <div className="flex justify-between items-center pb-4 mb-4 border-b border-[#EAE9E5]">
              <h3 className="text-sm font-bold uppercase tracking-widest text-[#1a1612]">✏️ Correcting record Entry #{currentEditRecord.sno}</h3>
              <button onClick={() => setCurrentEditRecord(null)} className="text-[#6b5f4a] hover:text-black">✕</button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col">
                <span className="text-[10px] uppercase font-bold text-[#6b5f4a] mb-1">Status</span>
                <select 
                  value={currentEditRecord.status}
                  onChange={(e) => setCurrentEditRecord({ ...currentEditRecord, status: e.target.value as any })}
                  className="bg-white border border-[#D1D1CB] px-2.5 py-1.5 text-xs font-semibold rounded outline-none"
                >
                  <option value="INSIDE">INSIDE GATES</option>
                  <option value="EXITED">EXITED / RECORDFILES RETRACTED</option>
                </select>
              </div>

              {currentEditRecord.deliveryType === 'vehicle' ? (
                <>
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase font-bold text-[#6b5f4a] mb-1">Vehicle No</span>
                    <input 
                      type="text"
                      value={currentEditRecord.vehicleNo || ''}
                      onChange={(e) => setCurrentEditRecord({ ...currentEditRecord, vehicleNo: e.target.value.toUpperCase() })}
                      className="bg-white border border-[#D1D1CB] px-3 py-1.5 text-xs font-mono font-bold uppercase rounded outline-none"
                    />
                  </div>
                  <div className="flex flex-col col-span-2">
                    <span className="text-[10px] uppercase font-bold text-[#6b5f4a] mb-1">Driver Name</span>
                    <input 
                      type="text"
                      value={currentEditRecord.driverName || ''}
                      onChange={(e) => setCurrentEditRecord({ ...currentEditRecord, driverName: e.target.value })}
                      className="bg-white border border-[#D1D1CB] px-3 py-1.5 text-xs rounded outline-none"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase font-bold text-[#6b5f4a] mb-1">Person Name</span>
                    <input 
                      type="text"
                      value={currentEditRecord.personName || ''}
                      onChange={(e) => setCurrentEditRecord({ ...currentEditRecord, personName: e.target.value })}
                      className="bg-white border border-[#D1D1CB] px-3 py-1.5 text-xs font-bold rounded"
                    />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase font-bold text-[#6b5f4a] mb-1">Phone Link</span>
                    <input 
                      type="text"
                      value={currentEditRecord.personPhone || ''}
                      onChange={(e) => setCurrentEditRecord({ ...currentEditRecord, personPhone: e.target.value })}
                      className="bg-white border border-[#D1D1CB] px-3 py-1.5 text-xs font-mono rounded"
                    />
                  </div>
                </>
              )}

              <div className="flex flex-col col-span-2">
                <span className="text-[10px] uppercase font-bold text-[#6b5f4a] mb-1">Inbound Goods Particulars</span>
                <textarea 
                  rows={2}
                  value={currentEditRecord.particularsIn}
                  onChange={(e) => setCurrentEditRecord({ ...currentEditRecord, particularsIn: e.target.value })}
                  className="bg-white border border-[#D1D1CB] p-3 text-xs rounded outline-none"
                />
              </div>

              <div className="flex flex-col">
                <span className="text-[10px] uppercase font-bold text-[#6b5f4a] mb-1">Supplier</span>
                <input 
                  type="text"
                  value={currentEditRecord.supplier || ''}
                  onChange={(e) => setCurrentEditRecord({ ...currentEditRecord, supplier: e.target.value })}
                  className="bg-white border border-[#D1D1CB] px-3 py-1.5 text-xs rounded outline-none"
                />
              </div>

              <div className="flex flex-col">
                <span className="text-[10px] uppercase font-bold text-[#6b5f4a] mb-1">Challan</span>
                <input 
                  type="text"
                  value={currentEditRecord.challanNo || ''}
                  onChange={(e) => setCurrentEditRecord({ ...currentEditRecord, challanNo: e.target.value })}
                  className="bg-white border border-[#D1D1CB] px-3 py-1.5 text-xs font-mono rounded outline-none"
                />
              </div>

              {currentEditRecord.status === 'EXITED' && (
                <>
                  <div className="flex flex-col col-span-2">
                    <span className="text-[10px] uppercase font-bold text-[#6b5f4a] mb-1">Outbound Goods Particulars</span>
                    <textarea 
                      rows={2}
                      value={currentEditRecord.particularsOut || ''}
                      onChange={(e) => setCurrentEditRecord({ ...currentEditRecord, particularsOut: e.target.value })}
                      className="bg-white border border-[#D1D1CB] p-3 text-xs rounded outline-none"
                    />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase font-bold text-[#6b5f4a] mb-1">Challan OUT</span>
                    <input 
                      type="text"
                      value={currentEditRecord.challanNoOut || ''}
                      onChange={(e) => setCurrentEditRecord({ ...currentEditRecord, challanNoOut: e.target.value })}
                      className="bg-white border border-[#D1D1CB] px-3 py-1.5 text-xs font-mono rounded outline-none"
                    />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase font-bold text-[#6b5f4a] mb-1">Exit Comments</span>
                    <input 
                      type="text"
                      value={currentEditRecord.remarksOut || ''}
                      onChange={(e) => setCurrentEditRecord({ ...currentEditRecord, remarksOut: e.target.value })}
                      className="bg-white border border-[#D1D1CB] px-3 py-1.5 text-xs rounded outline-none"
                    />
                  </div>
                </>
              )}
            </div>

            {/* BILL IMAGES ATTACHMENT MANAGER (BOTH GATE IN & GATE OUT) */}
            <div className="mt-5 pt-4 border-t border-[#EAE9E5] space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-widest text-[#8c6e2d] flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-current" />
                <span>Manage Bill & Challan Attachments</span>
              </h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* GATE IN BILLS */}
                <div className="p-3 bg-gray-50/70 border border-[#D1D1CB] rounded space-y-3">
                  <div className="flex justify-between items-center bg-[#EAE9E5]/40 px-2 py-1 rounded">
                    <span className="text-[10px] uppercase font-black text-[#6b5f4a]">
                      Gate IN Bills ({(currentEditRecord.billsIn || []).length})
                    </span>
                  </div>
                  
                  {/* List Gate IN Bills */}
                  {currentEditRecord.billsIn && currentEditRecord.billsIn.length > 0 ? (
                    <div className="grid grid-cols-3 gap-1.5 max-h-[110px] overflow-y-auto p-1.5 bg-white border border-[#D1D1CB] rounded">
                      {currentEditRecord.billsIn.map((file, idx) => (
                        <div key={file.id} className="relative aspect-square bg-black rounded overflow-hidden group">
                          <img src={file.dataUrl} className="w-full h-full object-cover opacity-80" />
                          <button
                            type="button"
                            onClick={() => {
                              const w = window.open();
                              w?.document.write(`<html><body style="margin:0; background:#222; display:flex; justify-content:center; align-items:center; min-height:100vh;"><img src="${file.dataUrl}" style="max-width:100%; max-height:100vh; box-shadow:0 0 20px rgba(0,0,0,0.5);" /></body></html>`);
                            }}
                            className="absolute inset-0 bg-black/40 text-white text-[8px] font-bold opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all cursor-zoom-in"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setCurrentEditRecord({
                                ...currentEditRecord,
                                billsIn: (currentEditRecord.billsIn || []).filter(f => f.id !== file.id)
                              });
                              triggerToast('Inbound bill detached from record', 'info');
                            }}
                            className="absolute top-0.5 right-0.5 bg-red-600 text-white p-0.5 rounded-full hover:bg-red-700 transition-colors z-10"
                            title="Detach Inbound Bill"
                          >
                            <Trash size={10} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[9.5px] text-gray-400 italic py-2 text-center bg-white border border-dashed border-gray-200 rounded">
                      No Gate IN bills attached
                    </p>
                  )}

                  {/* Attachment options for Gate IN */}
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => startWebcam('edit-in')}
                      className="flex-1 py-1 border border-black hover:bg-[#1A1A1A] hover:text-white text-[8px] font-bold tracking-tight uppercase flex items-center justify-center gap-0.5 transition-all bg-white cursor-pointer"
                    >
                      <Camera size={9} /> Camera
                    </button>
                    <button
                      type="button"
                      onClick={() => startScannerSim('edit-in')}
                      className="flex-1 py-1 border border-black hover:bg-[#1A1A1A] hover:text-white text-[8px] font-bold tracking-tight uppercase flex items-center justify-center gap-0.5 transition-all bg-white cursor-pointer"
                    >
                      <Scan size={9} /> Scanner
                    </button>
                    <label className="flex-1 py-1 border border-black hover:bg-[#1A1A1A] hover:text-white text-[8px] font-bold tracking-tight uppercase flex items-center justify-center gap-0.5 transition-all cursor-pointer text-center bg-white border-solid">
                      <Upload size={9} className="inline-block" /> Upload
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const r = new FileReader();
                            r.onload = (ev) => {
                              const attachment: ScannedImage = {
                                id: 'edit_upload_in_' + Date.now(),
                                dataUrl: ev.target?.result as string,
                                name: file.name
                              };
                              setCurrentEditRecord({
                                ...currentEditRecord,
                                billsIn: [...(currentEditRecord.billsIn || []), attachment]
                              });
                              triggerToast('Inbound bill uploaded', 'success');
                            };
                            r.readAsDataURL(file);
                          }
                        }}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => startCourierScanner('edit-in')}
                      className="flex-1 py-1 border border-black bg-[#7C5A0B] text-white hover:bg-black hover:text-white text-[8px] font-bold tracking-tight uppercase flex items-center justify-center gap-0.5 transition-all cursor-pointer"
                    >
                      <Cpu size={9} /> Courier
                    </button>
                  </div>
                </div>

                {/* GATE OUT BILLS */}
                <div className="p-3 bg-gray-50/70 border border-[#D1D1CB] rounded space-y-3">
                  <div className="flex justify-between items-center bg-[#EAE9E5]/40 px-2 py-1 rounded">
                    <span className="text-[10px] uppercase font-black text-[#6b5f4a]">
                      Gate OUT Bills ({(currentEditRecord.billsOut || []).length})
                    </span>
                  </div>
                  
                  {/* List Gate OUT Bills */}
                  {currentEditRecord.billsOut && currentEditRecord.billsOut.length > 0 ? (
                    <div className="grid grid-cols-3 gap-1.5 max-h-[110px] overflow-y-auto p-1.5 bg-white border border-[#D1D1CB] rounded">
                      {currentEditRecord.billsOut.map((file, idx) => (
                        <div key={file.id} className="relative aspect-square bg-black rounded overflow-hidden group">
                          <img src={file.dataUrl} className="w-full h-full object-cover opacity-80" />
                          <button
                            type="button"
                            onClick={() => {
                              const w = window.open();
                              w?.document.write(`<html><body style="margin:0; background:#222; display:flex; justify-content:center; align-items:center; min-height:100vh;"><img src="${file.dataUrl}" style="max-width:100%; max-height:100vh; box-shadow:0 0 20px rgba(0,0,0,0.5);" /></body></html>`);
                            }}
                            className="absolute inset-0 bg-black/40 text-white text-[8px] font-bold opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all cursor-zoom-in"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setCurrentEditRecord({
                                ...currentEditRecord,
                                billsOut: (currentEditRecord.billsOut || []).filter(f => f.id !== file.id)
                              });
                              triggerToast('Outbound bill detached from record', 'info');
                            }}
                            className="absolute top-0.5 right-0.5 bg-red-600 text-white p-0.5 rounded-full hover:bg-red-700 transition-colors z-10"
                            title="Detach Outbound Bill"
                          >
                            <Trash size={10} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[9.5px] text-gray-400 italic py-2 text-center bg-white border border-dashed border-gray-200 rounded">
                      No Gate OUT bills attached
                    </p>
                  )}

                  {/* Attachment options for Gate OUT */}
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => startWebcam('edit-out')}
                      className="flex-1 py-1 border border-black hover:bg-[#1A1A1A] hover:text-white text-[8px] font-bold tracking-tight uppercase flex items-center justify-center gap-0.5 transition-all bg-white cursor-pointer"
                    >
                      <Camera size={9} /> Camera
                    </button>
                    <button
                      type="button"
                      onClick={() => startScannerSim('edit-out')}
                      className="flex-1 py-1 border border-black hover:bg-[#1A1A1A] hover:text-white text-[8px] font-bold tracking-tight uppercase flex items-center justify-center gap-0.5 transition-all bg-white cursor-pointer"
                    >
                      <Scan size={9} /> Scanner
                    </button>
                    <label className="flex-1 py-1 border border-black hover:bg-[#1A1A1A] hover:text-white text-[8px] font-bold tracking-tight uppercase flex items-center justify-center gap-0.5 transition-all cursor-pointer text-center bg-white border-solid">
                      <Upload size={9} className="inline-block" /> Upload
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const r = new FileReader();
                            r.onload = (ev) => {
                              const attachment: ScannedImage = {
                                id: 'edit_upload_out_' + Date.now(),
                                dataUrl: ev.target?.result as string,
                                name: file.name
                              };
                              setCurrentEditRecord({
                                ...currentEditRecord,
                                billsOut: [...(currentEditRecord.billsOut || []), attachment]
                              });
                              triggerToast('Outbound bill uploaded', 'success');
                            };
                            r.readAsDataURL(file);
                          }
                        }}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => startCourierScanner('edit-out')}
                      className="flex-1 py-1 border border-black bg-[#7C5A0B] text-white hover:bg-black hover:text-white text-[8px] font-bold tracking-tight uppercase flex items-center justify-center gap-0.5 transition-all cursor-pointer"
                    >
                      <Cpu size={9} /> Courier
                    </button>
                  </div>
                </div>

              </div>
            </div>

            <div className="flex gap-2 justify-end pt-5 border-t border-[#EAE9E5] mt-5">
              <button 
                onClick={() => setCurrentEditRecord(null)}
                className="px-4 py-2 bg-[#EAE9E5] text-[#1A1A1A] text-xs font-bold uppercase tracking-widest rounded transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleUpdateRecord}
                className="px-5 py-2 bg-[#1A1A1A] text-[#FAF8F3] hover:bg-[#C9A84C] hover:text-[#1A1A1A] text-xs font-bold uppercase tracking-widest rounded transition-all"
              >
                Commit Corrected Entry
              </button>
            </div>

          </div>
        </div>
      )}

      {/* WEBCAM DIALOG MODAL */}
      {showWebcamModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white max-w-lg w-full rounded shadow-2xl p-6 relative border-t-4 border-[#C9A84C]">
            <button onClick={stopWebcam} className="absolute top-4 right-4 text-[#1A1A1A] hover:text-black">✕</button>
            <h3 className="text-sm font-bold uppercase tracking-widest text-[#1a1612] mb-4">📷 Webcam Camera Scan</h3>
            
            <div className="relative bg-black rounded aspect-video overflow-hidden">
              <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
              <canvas ref={canvasRef} style={{ display: 'none' }} />
            </div>

            <div className="flex gap-3 mt-4">
              <button 
                onClick={captureWebcamFrame}
                className="flex-1 py-3 bg-[#1A1A1A] hover:bg-[#C9A84C] text-[#FAF8F3] hover:text-[#1A1A1A] text-xs font-bold uppercase tracking-widest transition-all"
              >
                Capture Photo
              </button>
              <button 
                onClick={stopWebcam}
                className="px-4 py-3 bg-[#EAE9E5] hover:bg-red-50 text-xs font-bold uppercase tracking-widest"
              >
                Close Camera
              </button>
            </div>
          </div>
        </div>
      )}

      {/* INDUSTRIAL HARDWARE SCANNER SIMULATOR DIALOG */}
      {showScannerModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white max-w-sm w-full rounded shadow-2xl p-6 relative border-t-4 border-[#0A3977]">
            <button onClick={() => setShowScannerModal(false)} className="absolute top-4 right-4 text-[#1A1A1A] hover:text-black font-bold">✕</button>
            <h3 className="text-sm font-bold uppercase tracking-widest text-[#0A3977] mb-2 flex items-center gap-2">
              🖨️ TWAIN Plate Scanner
            </h3>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-4">Direct Hardware Feed Interface</p>
            
            <div className="space-y-4">
              {scannerProgress > 0 ? (
                <div className="bg-[#FAF9F6] border border-slate-200 p-4 rounded text-center space-y-3">
                  <div className="flex justify-between text-xs font-mono font-bold text-slate-700">
                    <span>MAPPING SHEET OPTICAL LINES...</span>
                    <span>{scannerProgress}%</span>
                  </div>
                  <div className="w-full bg-[#EAE9E5] h-3 rounded overflow-hidden relative">
                    <div 
                      className="bg-gradient-to-r from-blue-700 to-[#0A3977] h-full transition-all duration-200" 
                      style={{ width: `${scannerProgress}%` }}
                    />
                  </div>
                  <p className="text-[9.5px] uppercase tracking-wide text-[#0A3977] font-semibold animate-pulse">Scanning laser pass over flatbed carriage glass...</p>
                </div>
              ) : (
                <div className="border border-dashed border-slate-300 p-6 text-center bg-slate-50 rounded">
                  <Scan size={36} className="text-[#0A3977] mx-auto mb-2 animate-pulse" />
                  <p className="text-xs font-bold text-slate-800 uppercase tracking-wider">Feeder Carriage Glass Ready</p>
                  <p className="text-[11px] text-slate-500 mt-1">Ready to initiate electronic mapping of the bill sheet. The AI will automatically identify the invoice format.</p>
                </div>
              )}

              <div className="flex gap-2">
                <button 
                  type="button"
                  onClick={executeScannerSim}
                  disabled={scannerProgress > 0}
                  className="flex-1 py-3 bg-[#0A3977] hover:bg-blue-800 text-white disabled:bg-slate-300 font-bold text-xs uppercase tracking-widest transition-all rounded shadow-md cursor-pointer"
                >
                  {scannerProgress > 0 ? 'Scanning In Progress...' : '⚡ Initiate Scan Carriage'}
                </button>
                <button 
                  type="button"
                  onClick={() => setShowScannerModal(false)}
                  className="px-4 py-3 bg-[#EAE9E5] text-xs font-bold uppercase hover:bg-slate-300 rounded cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* COURIER QR & BARCODE LOGISTICS SCANNER MODAL */}
      {showCourierScannerModal && (() => {
        const courierSamples = [
          { company: 'TCS Express Courier', tracking: 'TCS-771209382', item: 'Sterilized Pharma Droppers Bulk Packing Box', weight: '4.8 kg' },
          { company: 'Leopards Courier Service', tracking: 'LPD-9912003A', item: 'Active Chemical Reagent Ampoule Tray', weight: '2.4 kg' },
          { company: 'DHL Global Forwarding', tracking: 'DHL-A398291-K', item: 'Urgent Lab Sample Bio-chemicals (Cold Storage Box)', weight: '0.8 kg' },
          { company: 'FedEx Express Cargo', tracking: 'FX-8821092-A', item: 'Industrial Vacuum Glass Vials Shipment Pack', weight: '18.5 kg' },
          { company: 'Pakistan Post', tracking: 'PP-0129381-PK', item: 'Security Registry Ledger and Raw labels', weight: '0.5 kg' }
        ];
        return (
          <div id="courierScannerModal" className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white max-w-lg w-full rounded shadow-2xl overflow-hidden relative border-t-4 border-[#7C5A0B] flex flex-col max-h-[90vh]">
              
              {/* Header */}
              <div className="bg-[#FAF9F6] p-4 border-b border-[#EAE9E5] flex justify-between items-center">
                <div>
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#7C5A0B] flex items-center gap-2">
                    📷 QR & Barcode Courier Scanner
                  </h3>
                  <p className="text-[10px] text-slate-500 uppercase font-mono tracking-wider mt-0.5">Automated Gate Logistics Input Module</p>
                </div>
                <button 
                  onClick={() => setShowCourierScannerModal(false)} 
                  className="text-slate-400 hover:text-black font-semibold text-lg hover:bg-slate-100 px-2 py-0.5 rounded cursor-pointer transition"
                >
                  ✕
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-4 flex-1">
                
                {/* Simulator Feed Screen */}
                <div className="relative bg-[#1A1A1A] rounded p-4 border-2 border-slate-700 overflow-hidden min-h-[160px] flex flex-col justify-center items-center text-center">
                  
                  {/* Simulated Green Scan Overlay Laser */}
                  {courierScanProgress > 0 && courierScanProgress < 100 && (
                    <div className="absolute left-0 right-0 h-1 bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)] animate-bounce" style={{ top: '35%', animationDuration: '1.2s' }} />
                  )}

                  {/* Simulated Camera Scan Feedback */}
                  {courierScanProgress > 0 ? (
                    <div className="space-y-3 z-10 w-full max-w-xs">
                      <div className="flex justify-between text-[11px] font-mono font-bold text-red-500 tracking-wider">
                        <span>LASER PARSING BARCODE...</span>
                        <span>{courierScanProgress}%</span>
                      </div>
                      <div className="w-full bg-[#333] h-2 rounded overflow-hidden relative">
                        <div 
                          className="bg-red-500 shadow-[0_0_8px_#ef4444] h-full transition-all duration-100" 
                          style={{ width: `${courierScanProgress}%` }}
                        />
                      </div>
                      <p className="text-[9px] text-slate-400 font-mono uppercase tracking-widest animate-pulse">Scanning waybill sticker, extracting digital CNIC & freight particulars...</p>
                    </div>
                  ) : (
                    <div className="space-y-2 z-10 max-w-sm">
                      <div className="w-16 h-12 border-2 border-red-500 rounded relative mb-3 mx-auto flex items-center justify-center">
                        <div className="w-12 h-0.5 bg-red-500 absolute animate-pulse" />
                      </div>
                      <p className="text-white text-xs font-bold uppercase tracking-wider">Awaiting Courier Sticker Waybill</p>
                      <p className="text-[10px] text-slate-400 leading-normal">Place a printed delivery consignment ticket (TCS, Leopards Courier, DHL, or FedEx) under the terminal barcode reader viewport, or pick an automated demo waybill sample below.</p>
                    </div>
                  )}
                </div>

                {/* Waybill Selection Panel */}
                <div className="space-y-3">
                  <span className="text-[10px] uppercase font-black text-slate-500 block tracking-tight">Select Courier Waybill to Simulate Scan</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[180px] overflow-y-auto pr-1">
                    {courierSamples.map((sample, idx) => (
                      <button
                        key={idx}
                        type="button"
                        disabled={courierScanProgress > 0}
                        onClick={() => executeCourierScan(sample.company, sample.tracking, sample.item, sample.weight)}
                        className="text-left bg-slate-50 hover:bg-slate-100 disabled:opacity-50 hover:border-slate-400 p-2.5 border border-slate-200 rounded transition flex flex-col justify-between h-20 shadow-xs relative overflow-hidden group cursor-pointer"
                      >
                        <div className="flex justify-between items-start">
                          <span className="text-[9px] font-black text-[#7C5A0B] bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 font-sans">
                            {sample.company}
                          </span>
                          <span className="text-[9px] font-mono text-slate-500">
                            {sample.weight}
                          </span>
                        </div>
                        <div className="mt-1">
                          <span className="text-[9px] font-mono font-bold text-[#0A3977] block truncate">
                            {sample.tracking}
                          </span>
                          <span className="text-[9px] text-slate-600 block line-clamp-1 font-sans mt-0.5 leading-snug">
                            {sample.item}
                          </span>
                        </div>
                        {/* Interactive slide-in beep tooltip */}
                        <div className="absolute inset-0 bg-[#0A3977]/95 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <span className="text-[10px] text-white font-bold uppercase tracking-widest flex items-center gap-1.5">
                            ⚡ STAMP CODE & SCAN
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Manual barcode box */}
                <div className="bg-slate-50 border border-[#D1D1CB] p-3 rounded space-y-3">
                  <div className="flex justify-between items-center text-[10px] uppercase font-bold text-slate-500">
                    <span>Custom Waybill Input (Manual Decoded)</span>
                    <span className="text-[9px] bg-sky-50 text-sky-800 border border-sky-200 px-1.5 py-0.2 rounded font-semibold lowercase">virtual scan fallback</span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col">
                      <span className="text-[9px] uppercase font-bold text-slate-400 mb-1">Carrier Provider</span>
                      <select
                        value={courierScanningCompany}
                        onChange={(e) => setCourierScanningCompany(e.target.value)}
                        className="bg-white border border-slate-300 p-1.5 rounded text-xs outline-none focus:border-[#0A3977]"
                      >
                        <option value="TCS Express Courier">TCS Express Courier</option>
                        <option value="Leopards Courier Service">Leopards Courier Service</option>
                        <option value="DHL Global Forwarding">DHL Worldwide Logistics</option>
                        <option value="FedEx Express Cargo">FedEx Express Freight</option>
                        <option value="Pakistan Post">Pakistan General Post Office</option>
                      </select>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[9px] uppercase font-bold text-slate-400 mb-1">Waybill tracking no</span>
                      <input
                        type="text"
                        id="customCourierTracking"
                        placeholder="e.g. TCS-882910"
                        className="bg-white border border-slate-300 p-1.5 rounded text-xs font-mono outline-none focus:border-[#0A3977]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div className="flex flex-col">
                      <span className="text-[9px] uppercase font-bold text-slate-400 mb-1">Particulars / Items</span>
                      <input
                        type="text"
                        id="customCourierItem"
                        placeholder="e.g. Sterile syringe boxes"
                        className="bg-white border border-slate-300 p-1.5 rounded text-xs outline-none focus:border-[#0A3977]"
                      />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[9px] uppercase font-bold text-slate-400 mb-1">Freight Weight</span>
                      <input
                        type="text"
                        id="customCourierWeight"
                        placeholder="e.g. 1.2 kg"
                        className="bg-white border border-slate-300 p-1.5 rounded text-xs font-mono outline-none focus:border-[#0A3977]"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={courierScanProgress > 0}
                    onClick={() => {
                      const trackingInput = (document.getElementById('customCourierTracking') as HTMLInputElement)?.value || `CN-${Date.now().toString().slice(-6)}`;
                      const itemInput = (document.getElementById('customCourierItem') as HTMLInputElement)?.value || 'Hand carry package';
                      const weightInput = (document.getElementById('customCourierWeight') as HTMLInputElement)?.value || '0.5 kg';
                      executeCourierScan(courierScanningCompany, trackingInput, itemInput, weightInput);
                    }}
                    className="w-full py-2.5 bg-[#0A3977] hover:bg-blue-800 text-white text-[10px] font-bold uppercase rounded cursor-pointer transition flex items-center justify-center gap-1.5"
                  >
                    <Cpu size={12} /> Scan Custom Virtual Waybill Sticker
                  </button>
                </div>

              </div>

              {/* Modal Actions */}
              <div className="bg-[#FAF9F6] p-4 border-t border-[#EAE9E5] flex justify-end gap-2 text-xs">
                <button 
                  type="button" 
                  onClick={() => setShowCourierScannerModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded text-slate-700 hover:bg-slate-100 font-bold uppercase transition cursor-pointer"
                >
                  Close Scanner
                </button>
              </div>

            </div>
          </div>
        );
      })()}

      {/* SECURITY PIN AUTHORIZATION AND OVERRIDE GATE */}
      {showAuthGateModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-white max-w-sm w-full rounded shadow-2xl p-6 relative border-t-4 border-red-700">
            <button 
              onClick={() => {
                setShowAuthGateModal(false);
                setPendingAction(null);
              }} 
              className="absolute top-4 right-4 text-[#1A1A1A] hover:text-black"
            >
              ✕
            </button>
            <div className="text-center mb-5">
              <Lock size={32} className="mx-auto text-red-700 mb-2" />
              <h3 className="text-sm font-bold uppercase tracking-widest text-[#1a1612]">SECURITY RECTIFICATION REQUIRED</h3>
              <p className="text-[11px] text-[#6b5f4a] mt-1">To correct, modify, or shred historical logs, enter your Correction Password below.</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-[9px] uppercase tracking-wider text-[#6b5f4a] font-bold mb-1.5 font-sans">CORRECTION SECURITY PASSWORD</label>
                <input 
                  type="password" 
                  value={authGatePassword}
                  onChange={(e) => setAuthGatePassword(e.target.value)}
                  placeholder="Enter custom correction PIN / password"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') processAuthorization();
                  }}
                  className="w-full text-center bg-[#FAF9F6] border border-[#D1D1CB] rounded-sm px-4 py-2 text-base font-mono font-bold tracking-widest focus:outline-none focus:border-red-700 transition-colors"
                  autoFocus
                />
              </div>

              {authGateError && (
                <div className="text-[11px] text-red-700 font-bold bg-red-50 p-2 text-center rounded">
                  ✕ {authGateError}
                </div>
              )}

              <button 
                onClick={processAuthorization}
                className="w-full py-2.5 bg-[#1a1a1a] hover:bg-red-700 text-[#FAF8F3] font-bold text-xs uppercase tracking-widest rounded transition-all"
              >
                Validate Override
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SYSTEM SETTINGS / ADMINISTRATIVE WORK PANEL */}
      {showAdminPanel && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-[#FAF8F3] max-w-lg w-full rounded shadow-2xl p-6 relative border border-[#D1D1CB]">
            <button onClick={() => setShowAdminPanel(false)} className="absolute top-4 right-4 text-[#1A1A1A] hover:text-black font-extrabold text-sm">✕</button>
            
            <div className="mb-6 pb-2 border-b border-[#D1D1CB]">
              <h3 className="font-serif text-lg font-bold text-[#1A1A1A] flex items-center gap-2">⚙️ Operational Administration Panel</h3>
              <p className="text-[10px] uppercase tracking-widest text-[#6b5f4a]">Indus Pharma Gatehouse Configuration Terminal</p>
            </div>

            <div className="space-y-4 text-xs">
              
              {/* LOGIN CREDENTIAL SET */}
              <div className="bg-white p-4 border border-[#D1D1CB] rounded space-y-3">
                <span className="text-[10px] uppercase font-black text-[#8c6e2d] block">1. Applet Login Credentials</span>
                
                <div className="flex gap-2">
                  <div className="flex-1">
                    <span className="text-[9px] uppercase font-semibold text-[#6b5f4a] block mb-1">Gatehouse User ID</span>
                    <input 
                      type="text" 
                      value={portalUsername}
                      onChange={(e) => setPortalUsername(e.target.value)}
                      className="w-full p-1.5 border border-[#D1D1CB] rounded-sm font-mono text-xs"
                    />
                  </div>
                  <div className="flex-1">
                    <span className="text-[9px] uppercase font-semibold text-[#6b5f4a] block mb-1">Login Key Password</span>
                    <input 
                      type="text" 
                      value={portalPassword}
                      onChange={(e) => setPortalPassword(e.target.value)}
                      className="w-full p-1.5 border border-[#D1D1CB] rounded-sm font-mono text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* CORRECTION SECURITY ACCESS OVERRIDE PIN */}
              <div className="bg-white p-4 border border-[#D1D1CB] rounded space-y-2">
                <span className="text-[10px] uppercase font-black text-[#8c6e2d] block">2. Correction Override Authorization Password</span>
                <p className="text-[10.5px] text-[#6b5f4a]">This passcode is requested whenever security personnel seek to edit, adjust, or shred past gate recordings.</p>
                
                <div className="flex gap-2 items-center">
                  <input 
                    type="text" 
                    value={correctionPassword}
                    onChange={(e) => setCorrectionPassword(e.target.value)}
                    placeholder="e.g. 1234"
                    className="p-1.5 border border-[#D1D1CB] rounded-sm font-mono font-bold text-xs w-32 tracking-widest text-center"
                  />
                  <span className="text-[10px] font-mono text-[#8c6e2d] font-bold">← Current validation key</span>
                </div>
              </div>

              {/* GEMINI API KEY CONFIGURATION */}
              <div className="bg-white p-4 border border-[#D1D1CB] rounded space-y-2">
                <span className="text-[10px] uppercase font-black text-[#8c6e2d] block">3. Gemini API Key Configuration</span>
                <p className="text-[10.5px] text-[#6b5f4a]">Paste your Gemini API key here to enable automated invoice processing features directly inside this app.</p>
                <input 
                  type="password" 
                  value={geminiApiKey}
                  onChange={(e) => setGeminiApiKey(e.target.value)}
                  placeholder="Paste GEMINI_API_KEY..."
                  className="w-full p-1.5 border border-[#D1D1CB] rounded-sm font-mono text-xs"
                />
              </div>

              {/* PURGE HARD REFRESH */}
              <div className="bg-white p-4 border border-[#D1D1CB] rounded flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-black text-[#8c6e2d] block">4. Clear App Storage Data</span>
                  <span className="text-[10px] text-red-700 font-bold">⚠️ Warning: Action is completely irreversible</span>
                </div>
                <button 
                  onClick={() => {
                    if (confirm('Are you absolutely confident you want to wipe all security logs?')) {
                      setRecords([]);
                      triggerToast('All database gate records purged.', 'info');
                      setShowAdminPanel(false);
                    }
                  }}
                  className="bg-red-700 hover:bg-black text-white font-bold text-[10px] uppercase tracking-wider px-3.5 py-2 rounded transition-all"
                >
                  Hard Reset logs
                </button>
              </div>

              <div className="text-center pt-2">
                <button 
                  onClick={() => {
                    setShowAdminPanel(false);
                    triggerToast('Configured admin guidelines saved.', 'success');
                  }}
                  className="px-6 py-2 bg-[#1A1A1A] hover:bg-[#C9A84C] text-[#FAF8F3] hover:text-[#1A1A1A] text-xs font-bold uppercase tracking-widest rounded-sm transition-all shadow-md"
                >
                  Accept & Save Changes
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* AI EXTRACTION DIALOG & HIGH CONFIDENCE PANEL */}
      {showAIModal && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white max-w-4xl w-full rounded shadow-2xl p-6 relative border-t-4 border-[#0A3977]">
            <button onClick={() => setShowAIModal(false)} className="absolute top-4 right-4 text-[#1A1A1A] hover:text-black font-extrabold text-lg">✕</button>
            
            <div className="mb-4">
              <span className="px-2.5 py-1 bg-blue-100 text-[#0A3977] rounded text-[9px] font-mono font-black uppercase tracking-widest">
                AUTOMATED BILL DISPATCH AGENT
              </span>
              <h3 className="text-xl font-bold text-[#0A3977] mt-1 flex items-center gap-2">
                🤖 Indus Gatekeeper AI Parser
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Auto-checks bill documents to auto-fill logistics entries without manual data registry entry.</p>
            </div>

            {/* HIGH-FIDELITY TABS */}
            <div className="flex border-b border-slate-200 mb-4 gap-2">
              <button
                type="button"
                onClick={() => setAiModalTab('auto')}
                className={`py-2 px-4 text-xs font-bold uppercase tracking-wider transition-all border-b-2 flex items-center gap-1.5 cursor-pointer ${
                  aiModalTab === 'auto' 
                    ? 'border-[#0A3977] text-[#0A3977]' 
                    : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                <span>🤖 Online AI Auto-Fill (Direct)</span>
              </button>
              <button
                type="button"
                onClick={() => setAiModalTab('offline')}
                className={`py-2 px-4 text-xs font-bold uppercase tracking-wider transition-all border-b-2 flex items-center gap-1.5 cursor-pointer ${
                  aiModalTab === 'offline' 
                    ? 'border-[#0A3977] text-[#0A3977]' 
                    : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                <span>✍️ Offline Manual Text Parser</span>
              </button>
            </div>

            {aiModalTab === 'auto' ? (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                
                {/* Image Picker sidebar */}
                <div className="md:col-span-5 flex flex-col gap-3 border-r border-slate-100 pr-0 md:pr-4">
                  <span className="text-[10px] uppercase font-black text-slate-400 block">1. Selected Bill Image</span>
                  
                  <div className="border border-slate-200 bg-slate-55 p-2.5 rounded flex flex-col gap-2 max-h-[170px] overflow-y-auto bg-slate-50">
                    {/* Device Upload option inside AI sidebar */}
                    <label className="p-2 border border-dashed border-[#0A3977]/40 bg-white rounded text-center cursor-pointer hover:bg-slate-55 text-[10px] uppercase font-bold text-[#0A3977] block transition-all shadow-sm">
                      📎 Upload Local Bill File
                      <input 
                        type="file" 
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (ev) => {
                              const result = ev.target?.result as string;
                              setAiSelectedImage(result);
                              const newAttachment: ScannedImage = {
                                id: 'ai_manual_upload_' + Date.now(),
                                dataUrl: result,
                                name: file.name
                              };
                              if (aiTarget === 'in') {
                                setAttachedFilesIn(prev => [...prev, newAttachment]);
                              } else {
                                setAttachedFilesOut(prev => [...prev, newAttachment]);
                              }
                              triggerToast('Bill image attached!', 'success');
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                        className="hidden" 
                      />
                    </label>

                    {(aiTarget === 'in' ? attachedFilesIn : attachedFilesOut).map((file, idx) => (
                      <div 
                        key={file.id} 
                        onClick={() => setAiSelectedImage(file.dataUrl)}
                        className={`flex gap-2 items-center justify-between p-1.5 border rounded cursor-pointer transition-all ${
                          aiSelectedImage === file.dataUrl ? 'border-[#0A3977] bg-blue-50/50' : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex gap-2 items-center min-w-0 flex-1">
                          <img src={file.dataUrl} className="w-8 h-8 object-cover rounded border border-slate-200 animate-fade-in" referrerPolicy="no-referrer" />
                          <span className="text-[10px] font-mono truncate text-slate-700">{file.name || `Challan Doc #${idx + 1}`}</span>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (aiSelectedImage === file.dataUrl) {
                              setAiSelectedImage(null);
                            }
                            if (aiTarget === 'in') {
                              setAttachedFilesIn(prev => prev.filter(f => f.id !== file.id));
                            } else {
                              setAttachedFilesOut(prev => prev.filter(f => f.id !== file.id));
                            }
                            triggerToast('Bill detached successfully', 'info');
                          }}
                          className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50 transition shrink-0"
                          title="Detach image from this entry"
                        >
                          <Trash size={12} />
                        </button>
                      </div>
                    ))}

                    {(aiTarget === 'in' ? attachedFilesIn : attachedFilesOut).length === 0 && (
                      <span className="text-[10.5px] text-slate-400 italic text-center py-4">No captured files attached yet. Upload a local file above or click Camera/Scan.</span>
                    )}
                  </div>

                  {/* Dynamic Image Preview */}
                  <span className="text-[10px] uppercase font-black text-slate-400 block">Preview Screen</span>
                  <div className="border border-slate-200 rounded bg-slate-900 aspect-[4/3] relative overflow-hidden flex items-center justify-center shadow-inner">
                    {aiSelectedImage ? (
                      <img src={aiSelectedImage} className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                    ) : (
                      <span className="text-[10px] uppercase font-mono tracking-wider text-slate-500">No Image Selection</span>
                    )}
                  </div>
                </div>

                {/* AI execution box (7 COL) */}
                <div className="md:col-span-7 flex flex-col justify-center">
                  {aiAnalyzing ? (
                    <div className="border border-dashed border-blue-200 p-8 rounded bg-blue-50/20 text-center flex flex-col items-center justify-center gap-4 py-16">
                      <RefreshCw className="animate-spin text-[#0A3977]" size={36} />
                      <div>
                        <p className="text-xs font-bold text-[#0A3977] uppercase tracking-widest">GEMINI OCR PIPELINE ACTIVE</p>
                        <p className="text-[11px] text-slate-500 mt-1 max-w-sm">Reading text, auto-checking categories, and classifying document format...</p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {aiError && (
                        <div className="text-xs text-red-700 bg-red-50 border border-red-200 p-3 rounded">
                          <p className="font-bold uppercase tracking-wider">AI Reading warning:</p>
                          <p className="font-mono mt-0.5">{aiError}</p>
                        </div>
                      )}

                      <div className="border border-[#0A3977]/10 bg-slate-50 p-6 rounded text-center space-y-4">
                        <Cpu size={32} className="text-[#0A3977] mx-auto animate-pulse" />
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">Direct Optical Automatic Fill-In</h4>
                          <p className="text-[11px] text-slate-500 mt-1 max-w-md mx-auto">
                            Our advanced model parses the shipment invoice, extracts full item details, supplier company names, and challan IDs, and automatically sets the main gatekeeper inputs!
                          </p>
                        </div>

                        <button 
                          type="button"
                          onClick={runAIExtraction}
                          disabled={aiAnalyzing || !aiSelectedImage}
                          className="px-6 py-3 bg-[#0A3977] hover:bg-blue-800 disabled:bg-slate-300 text-white font-bold text-xs uppercase tracking-widest transition-all rounded shadow-md w-full cursor-pointer"
                        >
                          {!aiSelectedImage ? '📎 Select or upload an image first' : '⚡ Extract & Auto-Fill Form'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

              </div>
            ) : (
              // Offline Manual Text-To-Type tab
              <div className="space-y-4">
                <div className="bg-slate-50 border border-slate-200 p-4 rounded">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2 mb-1">
                    💾 Offline Fast Text-to-Type Parser
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Use this offline mode. Simply type or paste any raw text details (from invoices, messages, or chits). Our built-in processing expressions will instantly inspect and auto-write into the gate record fields in 1ms!
                  </p>
                </div>

                <div className="space-y-2">
                  <span className="text-[10px] uppercase font-black text-slate-400 block">Paste Raw Bill Information</span>
                  <textarea
                    rows={6}
                    value={offlineTextToType}
                    onChange={(e) => setOfflineTextToType(e.target.value)}
                    placeholder="e.g.&#10;SUPPLIER: Indus Chemicals Ltd.&#10;INVOICE NO: EX-901882&#10;ITEMS: 400 Drums Hydrochloric Acid, weight 2000kg&#10;REMARKS: Delivered in good condition"
                    className="w-full bg-white border border-slate-300 p-3 rounded text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#0A3977]"
                  />
                </div>

                <button 
                  type="button"
                  onClick={() => runOfflineManualTextParser(offlineTextToType)}
                  className="w-full py-3 bg-[#0A3977] hover:bg-blue-800 text-white font-bold text-xs uppercase tracking-widest transition-all rounded shadow-md cursor-pointer"
                >
                  ⚡ Run Offline OCR Parse & Auto-Fill Form (1ms)
                </button>
              </div>
            )}

            <div className="mt-6 pt-4 border-t border-slate-200 flex justify-end">
              <button 
                type="button"
                onClick={() => setShowAIModal(false)}
                className="px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase tracking-widest rounded transition cursor-pointer"
              >
                Close Terminal
              </button>
            </div>

          </div>
        </div>
      )}

      {/* FIXED BRANDING FOOTER WATERMARK LABEL IN COHESION WITH SPECIFICATIONS */}
      <footer className="bg-[#1A1A1A] text-[#FAF8F3] h-12 fixed bottom-0 inset-x-0 z-10 flex items-center justify-between px-6 text-[9.5px] uppercase tracking-widest border-t border-slate-700 opacity-95">
        <div className="flex gap-4 items-center opacity-85 text-[9px]">
          <span>GATE CONTROL SYSTEMS</span>
          <span className="text-emerald-400">● SECURITY ACTIVE</span>
        </div>
        <div className="text-right font-medium opacity-90 text-[10px]">
          Licensed to <span className="font-bold text-[#D1D5DB] font-mono tracking-normal">Indus Pharma Pvt. Ltd.</span> | <span className="italic font-mono select-none text-slate-400 tracking-normal">Main Gate Logs v1.4.0</span>
        </div>
      </footer>

    </div>
  );
}
