import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  CreditCard, 
  BookOpen, 
  User, 
  LogOut, 
  Receipt, 
  Download, 
  ChevronRight,
  GraduationCap,
  Calendar,
  Bell,
  CheckCircle,
  Clock,
  RefreshCw,
  Smartphone,
  X
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

export default function StudentPortal() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [student, setStudent] = useState<any>(null);
  const [admissionNumber, setAdmissionNumber] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [loginError, setLoginError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [receipts, setReceipts] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentForm, setPaymentForm] = useState({ amount: '', phone: '' });
  const [paymentStatus, setPaymentStatus] = useState<{ state: 'idle' | 'sending' | 'waiting' | 'success' | 'failed'; message: string; checkoutRequestId?: string }>({
    state: 'idle',
    message: ''
  });

  const [courses, setCourses] = useState([
    { code: "BIT 2101", title: "Software Engineering I", units: 3, status: "Registered" },
    { code: "BIT 2102", title: "Database Systems", units: 3, status: "Registered" },
    { code: "BIT 2103", title: "Data Structures", units: 3, status: "Registered" },
    { code: "BIT 2104", title: "Web Development", units: 3, status: "Pending" },
    { code: "BIT 2105", title: "Network Security", units: 3, status: "Available" },
  ]);

  const [results, setResults] = useState([
    { code: "BIT 1101", title: "Intro to Computing", grade: "A", year: "2023", sem: "1" },
    { code: "BIT 1102", title: "Programming I", grade: "B+", year: "2023", sem: "1" },
    { code: "BIT 1103", title: "Mathematics for IT", grade: "A-", year: "2023", sem: "1" },
    { code: "BIT 1201", title: "Programming II", grade: "A", year: "2023", sem: "2" },
    { code: "BIT 1202", title: "Operating Systems", grade: "B", year: "2023", sem: "2" },
  ]);

  const confirmedTransactions = receipts.filter((receipt) => receipt.status === 'success');
  const otherTransactions = receipts.filter((receipt) => receipt.status !== 'success');
  const confirmedModalReceipt = paymentStatus.checkoutRequestId
    ? confirmedTransactions.find((receipt) =>
        receipt.checkout_request_id === paymentStatus.checkoutRequestId ||
        receipt.reference === paymentStatus.checkoutRequestId
      )
    : null;

  useEffect(() => {
    const savedStudent = localStorage.getItem('student_user');
    if (savedStudent) {
      setStudent(JSON.parse(savedStudent));
      setIsLoggedIn(true);
    }
  }, []);

  useEffect(() => {
    if (isLoggedIn && student) {
      fetchReceipts();
      fetchAnnouncements();
    }
  }, [isLoggedIn, student]);

  useEffect(() => {
    if (paymentStatus.state !== 'success') return;

    const timeoutId = window.setTimeout(() => {
      setIsPaymentModalOpen(false);
      setPaymentStatus({ state: 'idle', message: '' });
      setPaymentForm({ amount: '', phone: student?.phone || '' });
      setActiveTab('fees');
    }, 3500);

    return () => window.clearTimeout(timeoutId);
  }, [paymentStatus.state, student?.phone]);

  const fetchReceipts = async () => {
    try {
      const res = await fetch(`/api/student/receipts/${student.admission_number}`);
      const data = await res.json();
      setReceipts(data);
    } catch (e) {
      console.error("Error fetching receipts:", e);
    }
  };

  const refreshStudentProfile = async () => {
    if (!student) return;
    try {
      const res = await fetch(`/api/student/profile/${student.admission_number}`);
      const data = await res.json();
      if (data.success) {
        setStudent(data.student);
        localStorage.setItem('student_user', JSON.stringify(data.student));
      }
    } catch (e) {
      console.error("Error refreshing student profile:", e);
    }
  };

  const watchPaymentStatus = (checkoutRequestId: string) => {
    let attempts = 0;
    const interval = window.setInterval(async () => {
      attempts += 1;
      try {
        const res = await fetch(`/api/payment/status/${encodeURIComponent(checkoutRequestId)}`);
        const data = await res.json();
        if (data.success) {
          await fetchReceipts();
          if (data.payment.status !== 'pending') {
            window.clearInterval(interval);
            await refreshStudentProfile();
            await fetchReceipts();
            setPaymentStatus({
              state: data.payment.status === 'success' ? 'success' : 'failed',
              message: data.payment.status === 'success'
                ? 'Payment confirmed. Receipt is ready. This window will close shortly.'
                : data.payment.result_desc || 'Payment was not completed.',
              checkoutRequestId
            });
          }
        }
      } catch (e) {
        console.error("Error checking payment status:", e);
      }

      if (attempts >= 24) {
        window.clearInterval(interval);
      }
    }, 5000);
  };

  const fetchAnnouncements = async () => {
    try {
      const res = await fetch('/api/student/announcements');
      const data = await res.json();
      setAnnouncements(data);
    } catch (e) {
      console.error("Error fetching announcements:", e);
    }
  };

  const openPaymentModal = () => {
    if (!student) return;
    setPaymentForm({ amount: '', phone: student.phone || '' });
    setPaymentStatus({ state: 'idle', message: '' });
    setIsPaymentModalOpen(true);
  };

  const handleMakePayment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!student) return;

    const amount = Number(paymentForm.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setPaymentStatus({ state: 'failed', message: 'Enter a valid amount greater than zero.' });
      return;
    }

    if (!paymentForm.phone.trim()) {
      setPaymentStatus({ state: 'failed', message: 'Enter the M-Pesa phone number that should receive the STK prompt.' });
      return;
    }

    setIsPaying(true);
    setPaymentStatus({ state: 'sending', message: 'Sending secure M-Pesa STK prompt...' });
    try {
      const res = await fetch('/api/payment/stk-push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          admissionNumber: student.admission_number,
          amount,
          phone: paymentForm.phone
        })
      });
      const data = await res.json();
      if (data.success) {
        const checkoutRequestId = data.data?.CheckoutRequestID;
        setPaymentStatus({
          state: 'waiting',
          message: 'STK prompt sent. Enter your M-Pesa PIN on your phone; this page will update automatically.',
          checkoutRequestId
        });
        await fetchReceipts();
        if (checkoutRequestId) watchPaymentStatus(checkoutRequestId);
      } else {
        setPaymentStatus({ state: 'failed', message: data.message || 'Payment failed to start.' });
      }
    } catch (e) {
      setPaymentStatus({ state: 'failed', message: 'Payment error. Please try again.' });
    } finally {
      setIsPaying(false);
    }
  };

  const retryPayment = () => {
    setPaymentStatus({ state: 'idle', message: '' });
    setIsPaying(false);
  };

  const handleDownloadTranscript = () => {
    if (!student) return;
    window.open(`/api/student/transcript/download/${student.admission_number}`, '_blank');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setLoginError('');
    try {
      const res = await fetch('/api/student/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ admissionNumber, accessCode })
      });
      const data = await res.json();
      if (data.success) {
        setStudent(data.student);
        setIsLoggedIn(true);
        localStorage.setItem('student_user', JSON.stringify(data.student));
      } else {
        setLoginError(data.message);
      }
    } catch (e) {
      setLoginError('Server error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setStudent(null);
    localStorage.removeItem('student_user');
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-cuk-gray flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-cuk-white rounded-[40px] shadow-2xl overflow-hidden border border-black/5">
          <div className="bg-cuk-green p-10 text-center relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16"></div>
            <div className="w-20 h-20 bg-cuk-gold rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl rotate-3">
              <GraduationCap className="text-cuk-green w-10 h-10 -rotate-3" />
            </div>
            <h2 className="text-cuk-white text-3xl font-black uppercase tracking-tight">Student Portal</h2>
            <p className="text-cuk-gold text-[10px] font-black uppercase tracking-[0.3em] mt-2">The Co-operative University of Kenya</p>
          </div>
          <form onSubmit={handleLogin} className="p-10 space-y-6">
            {loginError && (
              <div className="bg-red-50 text-red-600 p-4 rounded-2xl text-xs font-bold border border-red-100 flex items-center gap-3">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                {loginError}
              </div>
            )}
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Admission Number</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-cuk-green/40 w-5 h-5" />
                <input 
                  type="text" 
                  value={admissionNumber}
                  onChange={(e) => setAdmissionNumber(e.target.value)}
                  className="w-full bg-cuk-gray/50 border-2 border-transparent rounded-2xl pl-12 pr-4 py-4 text-sm font-bold focus:bg-white focus:border-cuk-green/20 outline-none transition-all"
                  placeholder="e.g. CUK/001/2024"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Access PIN</label>
              <div className="relative">
                <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-cuk-green/40 w-5 h-5" />
                <input 
                  type="password" 
                  value={accessCode}
                  onChange={(e) => setAccessCode(e.target.value)}
                  className="w-full bg-cuk-gray/50 border-2 border-transparent rounded-2xl pl-12 pr-4 py-4 text-sm font-bold focus:bg-white focus:border-cuk-green/20 outline-none transition-all"
                  placeholder="4-digit PIN"
                  maxLength={4}
                  required
                />
              </div>
            </div>
            <button 
              type="submit"
              disabled={isLoading}
              className="w-full bg-cuk-green text-cuk-white py-5 rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:bg-cuk-charcoal transition-all shadow-xl shadow-cuk-green/20 disabled:opacity-50 active:scale-95"
            >
              {isLoading ? 'Verifying...' : 'Access Portal'}
            </button>
            <p className="text-center text-[10px] text-gray-400 font-medium">
              Forgot your PIN? Contact the ICT helpdesk.
            </p>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#F9FAFB] overflow-hidden font-sans">
      {/* Sidebar */}
      <aside className="w-72 bg-cuk-charcoal text-cuk-white flex flex-col shadow-2xl relative z-20">
        <div className="p-8">
          <div className="flex items-center gap-4 mb-12">
            <div className="w-12 h-12 bg-cuk-green rounded-2xl flex items-center justify-center shadow-lg">
              <GraduationCap className="text-cuk-gold w-7 h-7" />
            </div>
            <div>
              <h2 className="font-black text-lg leading-none uppercase tracking-tight">CUK Portal</h2>
              <p className="text-cuk-gold text-[9px] font-black tracking-widest uppercase mt-1">Student Edition</p>
            </div>
          </div>
          
          <nav className="space-y-2">
            <NavItem icon={<LayoutDashboard size={20} />} label="Overview" active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} />
            <NavItem icon={<CreditCard size={20} />} label="Fee Status" active={activeTab === 'fees'} onClick={() => setActiveTab('fees')} />
            <NavItem icon={<BookOpen size={20} />} label="Course Registration" active={activeTab === 'courses'} onClick={() => setActiveTab('courses')} />
            <NavItem icon={<GraduationCap size={20} />} label="Academic Results" active={activeTab === 'results'} onClick={() => setActiveTab('results')} />
            <NavItem icon={<Calendar size={20} />} label="Timetable" active={activeTab === 'timetable'} onClick={() => setActiveTab('timetable')} />
            <NavItem icon={<User size={20} />} label="My Profile" active={activeTab === 'profile'} onClick={() => setActiveTab('profile')} />
          </nav>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-3 text-white/50 hover:text-red-400 transition-colors font-black text-[10px] uppercase tracking-widest py-3 border border-white/10 rounded-xl"
          >
            <LogOut size={16} />
            Sign Out
          </button>
        </div>
        
        <div className="mt-auto p-8 border-t border-white/5">
          <div className="flex items-center gap-3 mb-6 p-3 bg-white/5 rounded-2xl">
            <div className="w-10 h-10 bg-cuk-green rounded-xl flex items-center justify-center text-cuk-gold font-black">
              {student.full_name.split(' ').map((n: string) => n[0]).join('')}
            </div>
            <div className="overflow-hidden">
              <p className="text-[11px] font-black uppercase tracking-tight truncate">{student.full_name}</p>
              <p className="text-[9px] text-white/40 font-bold truncate">{student.admission_number}</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-3 text-white/50 hover:text-red-400 transition-colors font-black text-[10px] uppercase tracking-widest py-3 border border-white/10 rounded-xl"
          >
            <LogOut size={16} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto relative">
        <header className="bg-white/80 backdrop-blur-md border-b border-black/5 px-10 py-6 flex justify-between items-center sticky top-0 z-10">
          <div>
            <h1 className="text-xl font-black text-cuk-charcoal uppercase tracking-tight">
              {activeTab === 'overview' ? 'Student Dashboard' : 
               activeTab === 'fees' ? 'Fee Management' : 
               activeTab === 'courses' ? 'Course Registration' : 
               activeTab === 'results' ? 'Academic Results' : 
               activeTab === 'profile' ? 'Student Profile' : 'Class Timetable'}
            </h1>
            <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest mt-1">
              Welcome back, {student.full_name.split(' ')[0]}
            </p>
          </div>
          
          <div className="flex items-center gap-4">
            <button className="p-3 bg-cuk-gray rounded-2xl text-cuk-charcoal hover:bg-cuk-green hover:text-white transition-all relative">
              <Bell size={20} />
              <div className="absolute top-2 right-2 w-2 h-2 bg-cuk-gold rounded-full border-2 border-white"></div>
            </button>
          </div>
        </header>

        <div className="p-10">
          {activeTab === 'overview' && (
            <div className="space-y-10">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="bg-cuk-green p-8 rounded-[32px] text-white shadow-xl shadow-cuk-green/20 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-110"></div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/60 mb-2">Current Balance</p>
                  <h3 className="text-3xl font-black tracking-tight">KES {student.balance.toLocaleString()}</h3>
                  <div className="mt-6 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest bg-white/10 w-fit px-3 py-1.5 rounded-full">
                    <Clock size={12} /> Due: 30th April
                  </div>
                </div>
                
                <div className="bg-white p-8 rounded-[32px] border border-black/5 shadow-sm">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-2">Current Course</p>
                  <h3 className="text-sm font-black text-cuk-charcoal uppercase tracking-tight leading-tight">{student.course}</h3>
                  <div className="mt-6 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-cuk-green">
                    <CheckCircle size={12} /> Year 2, Semester 1
                  </div>
                </div>

                <div className="bg-white p-8 rounded-[32px] border border-black/5 shadow-sm">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-2">Average Grade</p>
                  <h3 className="text-3xl font-black text-cuk-charcoal tracking-tight">B+</h3>
                  <div className="mt-6 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-cuk-gold">
                    <Award size={12} /> Dean's List Candidate
                  </div>
                </div>
              </div>

              {/* Charts & Activity */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                <div className="bg-white p-8 rounded-[40px] border border-black/5 shadow-sm">
                    <h3 className="text-sm font-black text-cuk-charcoal uppercase tracking-widest mb-8">Fee Transaction History</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={confirmedTransactions.slice(0, 6).reverse().map(r => ({ name: new Date(r.timestamp).toLocaleDateString('en-US', { month: 'short' }), amount: r.amount }))}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700, fill: '#999' }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700, fill: '#999' }} />
                        <Tooltip 
                          cursor={{ fill: '#f8f9fa' }}
                          contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' }}
                        />
                        <Bar dataKey="amount" fill="#006400" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white p-8 rounded-[40px] border border-black/5 shadow-sm">
                  <h3 className="text-sm font-black text-cuk-charcoal uppercase tracking-widest mb-8">Recent Announcements</h3>
                  <div className="space-y-4">
                    {announcements.length > 0 ? announcements.map((ann, i) => (
                      <div key={i} className="p-4 bg-cuk-gray/50 rounded-2xl border border-black/5">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[9px] font-black text-cuk-green uppercase tracking-widest bg-cuk-green/10 px-2 py-1 rounded-lg">{ann.category}</span>
                          <span className="text-[9px] text-gray-400 font-bold">{new Date(ann.created_at).toLocaleDateString()}</span>
                        </div>
                        <h4 className="text-xs font-black text-cuk-charcoal uppercase tracking-tight mb-1">{ann.title}</h4>
                        <p className="text-[10px] text-gray-500 leading-relaxed line-clamp-2">{ann.content}</p>
                      </div>
                    )) : (
                      <p className="text-center py-8 text-gray-400 font-bold italic text-xs">No announcements at the moment.</p>
                    )}
                  </div>
                </div>

                <div className="bg-white p-8 rounded-[40px] border border-black/5 shadow-sm">
                  <h3 className="text-sm font-black text-cuk-charcoal uppercase tracking-widest mb-8">Upcoming Deadlines</h3>
                  <div className="space-y-4">
                    {[
                      { title: "CAT 1: Software Engineering", date: "15th April", type: "Exam" },
                      { title: "Project Proposal Submission", date: "22nd April", type: "Assignment" },
                      { title: "Semester Fee Balance", date: "30th April", type: "Finance" }
                    ].map((item, i) => (
                      <div key={i} className="flex items-center justify-between p-4 bg-cuk-gray/50 rounded-2xl border border-black/5">
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            "w-10 h-10 rounded-xl flex items-center justify-center",
                            item.type === 'Exam' ? "bg-red-100 text-red-600" : item.type === 'Assignment' ? "bg-blue-100 text-blue-600" : "bg-cuk-gold/20 text-cuk-green"
                          )}>
                            {item.type === 'Exam' ? <BookOpen size={18} /> : item.type === 'Assignment' ? <CheckCircle size={18} /> : <CreditCard size={18} />}
                          </div>
                          <div>
                            <p className="text-[11px] font-black text-cuk-charcoal uppercase tracking-tight">{item.title}</p>
                            <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">{item.type}</p>
                          </div>
                        </div>
                        <p className="text-[10px] font-black text-cuk-green uppercase tracking-widest">{item.date}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'fees' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 bg-white p-8 rounded-[40px] border border-black/5 shadow-sm">
                  <div className="flex justify-between items-center mb-8">
                    <div>
                      <h3 className="text-sm font-black text-cuk-charcoal uppercase tracking-widest">Confirmed Transactions</h3>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mt-1">Receipts are available for confirmed M-Pesa payments</p>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="text-left border-b border-black/5">
                          <th className="pb-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Date</th>
                          <th className="pb-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Reference</th>
                          <th className="pb-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Amount</th>
                          <th className="pb-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Receipt</th>
                          <th className="pb-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Download</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/5">
                        {confirmedTransactions.map((receipt, i) => (
                          <tr key={i} className="group hover:bg-cuk-gray/30 transition-all">
                            <td className="py-4 text-[11px] font-bold text-cuk-charcoal">
                              {new Date(receipt.timestamp).toLocaleDateString()}
                            </td>
                            <td className="py-4 text-[11px] font-mono text-gray-500">
                              {friendlyPaymentRef(receipt.mpesa_receipt || receipt.reference || receipt.checkout_request_id)}
                            </td>
                            <td className="py-4 text-[11px] font-black text-cuk-green">
                              KES {receipt.amount.toLocaleString()}
                            </td>
                            <td className="py-4">
                              <span className="px-2 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest bg-green-100 text-green-700">
                                Confirmed
                              </span>
                            </td>
                            <td className="py-4 text-right">
                              <button 
                                onClick={() => window.open(`/api/student/receipt/download/${receipt.id}`, '_blank')}
                                className="inline-flex items-center gap-2 px-3 py-2 bg-cuk-gray rounded-lg text-cuk-charcoal hover:bg-cuk-green hover:text-white transition-all shadow-sm text-[9px] font-black uppercase tracking-widest"
                              >
                                <Download size={14} /> Receipt
                              </button>
                            </td>
                          </tr>
                        ))}
                        {confirmedTransactions.length === 0 && (
                          <tr>
                            <td colSpan={5} className="py-10 text-center text-xs font-bold italic text-gray-400">No confirmed transactions found</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {otherTransactions.length > 0 && (
                    <div className="mt-8 rounded-3xl bg-cuk-gray/40 p-5">
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-4">Pending or Failed Activity</h4>
                      <div className="space-y-3">
                        {otherTransactions.slice(0, 4).map((receipt) => (
                          <div key={receipt.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-white p-4 border border-black/5">
                            <div>
                              <p className="text-xs font-black text-cuk-charcoal">KES {Number(receipt.amount || 0).toLocaleString()}</p>
                              <p className="text-[10px] font-mono text-gray-400 mt-1">{friendlyPaymentRef(receipt.reference || receipt.checkout_request_id)}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={cn(
                                "px-2 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest",
                                receipt.status === 'pending' ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"
                              )}>
                                {receipt.status || 'pending'}
                              </span>
                              <button
                                onClick={() => window.open(`/payment/callback?checkoutRequestId=${encodeURIComponent(receipt.checkout_request_id || receipt.reference)}`, '_blank')}
                                className="px-3 py-2 bg-cuk-gray rounded-lg text-cuk-charcoal hover:bg-cuk-green hover:text-white transition-all text-[9px] font-black uppercase tracking-widest"
                              >
                                Status
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="space-y-8">
                  <div className="bg-cuk-green p-8 rounded-[32px] text-white">
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-white/50 mb-6">Fee Breakdown</h4>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center border-b border-white/10 pb-2">
                        <span className="text-[11px] font-medium">Tuition Fees</span>
                        <span className="text-[11px] font-black">KES 45,000</span>
                      </div>
                      <div className="flex justify-between items-center border-b border-white/10 pb-2">
                        <span className="text-[11px] font-medium">Library Fees</span>
                        <span className="text-[11px] font-black">KES 2,500</span>
                      </div>
                      <div className="flex justify-between items-center border-b border-white/10 pb-2">
                        <span className="text-[11px] font-medium">ICT Services</span>
                        <span className="text-[11px] font-black">KES 5,000</span>
                      </div>
                      <div className="flex justify-between items-center pt-2">
                        <span className="text-[11px] font-black uppercase tracking-widest text-cuk-gold">Total Due</span>
                        <span className="text-lg font-black text-cuk-gold">KES 52,500</span>
                      </div>
                    </div>
                  </div>
                  
                  <button 
                    onClick={openPaymentModal}
                    disabled={isPaying}
                    className="w-full bg-cuk-gold text-cuk-green py-5 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-cuk-charcoal hover:text-white transition-all shadow-xl shadow-cuk-gold/20 disabled:opacity-50"
                  >
                    Make Online Payment
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'courses' && (
            <div className="space-y-8">
              <div className="bg-white p-8 rounded-[40px] border border-black/5 shadow-sm">
                <div className="flex justify-between items-center mb-8">
                  <h3 className="text-sm font-black text-cuk-charcoal uppercase tracking-widest">Available Courses - Semester 1</h3>
                  <div className="flex items-center gap-4">
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Total Units: 15</span>
                    <button className="bg-cuk-green text-cuk-white px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-cuk-charcoal transition-all">
                      Confirm Registration
                    </button>
                  </div>
                </div>
                <div className="space-y-4">
                  {courses.map((course, i) => (
                    <div key={i} className="flex items-center justify-between p-6 bg-cuk-gray/30 rounded-3xl border border-black/5 group hover:border-cuk-green/20 transition-all">
                      <div className="flex items-center gap-6">
                        <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center text-cuk-green font-black text-xs shadow-sm">
                          {course.code}
                        </div>
                        <div>
                          <h4 className="text-sm font-black text-cuk-charcoal uppercase tracking-tight">{course.title}</h4>
                          <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">{course.units} Units</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-6">
                        <span className={cn(
                          "text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full",
                          course.status === 'Registered' ? "bg-green-100 text-green-600" : course.status === 'Pending' ? "bg-cuk-gold/20 text-cuk-green" : "bg-gray-100 text-gray-400"
                        )}>
                          {course.status}
                        </span>
                        {course.status === 'Available' && (
                          <button className="text-[10px] font-black text-cuk-green uppercase tracking-widest hover:underline">
                            Register
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'results' && (
            <div className="space-y-8">
              <div className="bg-white p-8 rounded-[40px] border border-black/5 shadow-sm">
                <div className="flex justify-between items-center mb-8">
                  <h3 className="text-sm font-black text-cuk-charcoal uppercase tracking-widest">Academic Transcript</h3>
                  <button 
                    onClick={handleDownloadTranscript}
                    className="flex items-center gap-2 bg-cuk-gray px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-cuk-green hover:text-white transition-all"
                  >
                    <Download size={14} /> Download Transcript
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="text-left border-b border-black/5">
                        <th className="pb-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Course Code</th>
                        <th className="pb-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Course Title</th>
                        <th className="pb-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">Year/Sem</th>
                        <th className="pb-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Grade</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/5">
                      {results.map((res, i) => (
                        <tr key={i} className="group hover:bg-cuk-gray/30 transition-all">
                          <td className="py-5 text-[11px] font-black text-cuk-green">{res.code}</td>
                          <td className="py-5 text-[11px] font-bold text-cuk-charcoal uppercase">{res.title}</td>
                          <td className="py-5 text-[11px] font-medium text-gray-500 text-center">Y{res.year} S{res.sem}</td>
                          <td className="py-5 text-right">
                            <span className={cn(
                              "text-sm font-black",
                              res.grade.startsWith('A') ? "text-green-600" : "text-cuk-charcoal"
                            )}>
                              {res.grade}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="max-w-4xl space-y-8">
              <div className="bg-white p-10 rounded-[40px] border border-black/5 shadow-sm flex flex-col md:flex-row gap-10 items-center">
                <div className="w-40 h-40 bg-cuk-green rounded-[48px] flex items-center justify-center text-cuk-gold text-5xl font-black shadow-2xl shadow-cuk-green/20">
                  {student.full_name.split(' ').map((n: string) => n[0]).join('')}
                </div>
                <div className="flex-1 space-y-6 text-center md:text-left">
                  <div>
                    <h2 className="text-3xl font-black text-cuk-charcoal uppercase tracking-tight">{student.full_name}</h2>
                    <p className="text-sm text-cuk-green font-bold uppercase tracking-widest mt-1">{student.admission_number}</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <ProfileItem label="Email Address" value={student.email} />
                    <ProfileItem label="Phone Number" value={student.phone} />
                    <ProfileItem label="Current Course" value={student.course} />
                    <ProfileItem label="Year of Study" value="Year 2, Semester 1" />
                  </div>
                </div>
              </div>
              
              <div className="bg-cuk-charcoal p-10 rounded-[40px] text-white">
                <h3 className="text-sm font-black uppercase tracking-widest text-cuk-gold mb-8">Security & Access</h3>
                <div className="flex flex-col sm:flex-row gap-6">
                  <button className="flex-1 bg-white/10 border border-white/10 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-white/20 transition-all">
                    Change Access PIN
                  </button>
                  <button className="flex-1 bg-white/10 border border-white/10 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-white/20 transition-all">
                    Update Contact Info
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {isPaymentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-[32px] bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-cuk-green p-6 text-white">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cuk-gold">
                  <Smartphone className="h-6 w-6 text-cuk-green" />
                </div>
                <div>
                  <h3 className="text-lg font-black uppercase tracking-tight">M-Pesa Payment</h3>
                  <p className="text-[10px] font-black uppercase tracking-widest text-cuk-gold">Secure STK push</p>
                </div>
              </div>
              <button
                onClick={() => setIsPaymentModalOpen(false)}
                className="rounded-xl p-2 text-white/70 hover:bg-white/10 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleMakePayment} className="space-y-5 p-6">
              <div className="rounded-2xl bg-cuk-gray p-4">
                <p className="text-[9px] font-black uppercase tracking-widest text-gray-400">Paying as</p>
                <div className="mt-1 flex items-center justify-between gap-4">
                  <p className="text-sm font-black text-cuk-charcoal">{student.full_name}</p>
                  <p className="text-xs font-black text-cuk-green">KES {student.balance.toLocaleString()} due</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Amount</label>
                  <input
                    type="number"
                    min="1"
                    value={paymentForm.amount}
                    onChange={(event) => setPaymentForm({ ...paymentForm, amount: event.target.value })}
                    className="w-full rounded-2xl bg-cuk-gray px-4 py-4 text-sm font-bold outline-none focus:ring-2 focus:ring-cuk-green/20"
                    placeholder="1000"
                    disabled={paymentStatus.state === 'waiting' || isPaying}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">M-Pesa Phone</label>
                  <input
                    type="tel"
                    value={paymentForm.phone}
                    onChange={(event) => setPaymentForm({ ...paymentForm, phone: event.target.value })}
                    className="w-full rounded-2xl bg-cuk-gray px-4 py-4 text-sm font-bold outline-none focus:ring-2 focus:ring-cuk-green/20"
                    placeholder="0712345678"
                    disabled={paymentStatus.state === 'waiting' || isPaying}
                    required
                  />
                </div>
              </div>

              {paymentStatus.message && (
                <div className={cn(
                  "flex items-start gap-3 rounded-2xl border p-4 text-xs font-bold",
                  paymentStatus.state === 'success' ? "border-green-200 bg-green-50 text-green-700" :
                  paymentStatus.state === 'failed' ? "border-red-200 bg-red-50 text-red-700" :
                  "border-yellow-200 bg-yellow-50 text-yellow-700"
                )}>
                  {paymentStatus.state === 'success' ? <CheckCircle size={18} /> : paymentStatus.state === 'failed' ? <X size={18} /> : <RefreshCw size={18} className="animate-spin" />}
                  <div className="space-y-1">
                    <p>{paymentStatus.message}</p>
                    {paymentStatus.checkoutRequestId && (
                      <button
                        type="button"
                        onClick={() => window.open(`/payment/callback?checkoutRequestId=${encodeURIComponent(paymentStatus.checkoutRequestId || '')}`, '_blank')}
                        className="text-[10px] font-black uppercase tracking-widest underline"
                      >
                        Open status page
                      </button>
                    )}
                  </div>
                </div>
              )}

              {paymentStatus.state === 'success' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {confirmedModalReceipt && (
                    <button
                      type="button"
                      onClick={() => window.open(`/api/student/receipt/download/${confirmedModalReceipt.id}`, '_blank')}
                      className="flex items-center justify-center gap-2 rounded-2xl bg-cuk-green py-4 text-[10px] font-black uppercase tracking-widest text-white transition-all hover:bg-cuk-charcoal"
                    >
                      <Download size={16} /> Download Receipt
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsPaymentModalOpen(false)}
                    className="flex items-center justify-center gap-2 rounded-2xl bg-cuk-gray py-4 text-[10px] font-black uppercase tracking-widest text-cuk-charcoal transition-all hover:bg-cuk-charcoal hover:text-white"
                  >
                    Close
                  </button>
                </div>
              ) : paymentStatus.state === 'failed' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={retryPayment}
                    className="flex items-center justify-center gap-2 rounded-2xl bg-cuk-gold py-4 text-[10px] font-black uppercase tracking-widest text-cuk-green shadow-xl shadow-cuk-gold/20 transition-all hover:bg-cuk-green hover:text-white"
                  >
                    <RefreshCw size={16} /> Try Again
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPaymentModalOpen(false)}
                    className="flex items-center justify-center gap-2 rounded-2xl bg-cuk-gray py-4 text-[10px] font-black uppercase tracking-widest text-cuk-charcoal transition-all hover:bg-cuk-charcoal hover:text-white"
                  >
                    Close
                  </button>
                </div>
              ) : (
                <button
                  type="submit"
                  disabled={isPaying || paymentStatus.state === 'waiting'}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-cuk-gold py-4 text-[10px] font-black uppercase tracking-widest text-cuk-green shadow-xl shadow-cuk-gold/20 transition-all hover:bg-cuk-green hover:text-white disabled:opacity-60"
                >
                  {isPaying ? <RefreshCw size={16} className="animate-spin" /> : <CreditCard size={16} />}
                  {isPaying ? 'Sending STK Push' : paymentStatus.state === 'waiting' ? 'Awaiting M-Pesa Confirmation' : 'Send STK Push'}
                </button>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function ProfileItem({ label, value }: { label: string, value: string }) {
  return (
    <div className="space-y-1">
      <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">{label}</p>
      <p className="text-xs font-bold text-cuk-charcoal">{value}</p>
    </div>
  );
}

function friendlyPaymentRef(value?: string) {
  if (!value) return 'Pending confirmation';
  if (value.startsWith('ws_CO_')) return `Tracking #${value.slice(-6)}`;
  return value;
}

function NavItem({ icon, label, active, onClick }: { icon: any, label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all",
        active 
          ? "bg-cuk-green text-cuk-gold shadow-lg shadow-cuk-green/20" 
          : "text-white/40 hover:text-white hover:bg-white/5"
      )}
    >
      {icon}
      {label}
      {active && <div className="ml-auto w-1.5 h-1.5 bg-cuk-gold rounded-full shadow-[0_0_8px_#FFD700]" />}
    </button>
  );
}

import { Award } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
