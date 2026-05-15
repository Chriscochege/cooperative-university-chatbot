import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  MessageSquare, 
  Settings, 
  Users, 
  LogOut, 
  Search, 
  Filter, 
  Download, 
  RefreshCw,
  Bot,
  Power,
  ChevronRight,
  Lock,
  User,
  AlertCircle,
  X,
  CreditCard,
  UserPlus,
  Eye,
  Plus,
  Mail,
  Phone,
  BookOpen,
  CheckCircle
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell,
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';

interface Log {
  id: number;
  session_id: string;
  sender: 'student' | 'leo_bot';
  content: string;
  needs_human: number;
  timestamp: string;
  student_info?: string;
}

interface Student {
  id: number;
  admission_number: string;
  full_name: string;
  email: string;
  phone: string;
  course: string;
  access_code: string;
  balance: number;
  created_at: string;
}

export default function AdminDashboard() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  
  const [logs, setLogs] = useState<Log[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [paymentCallbacks, setPaymentCallbacks] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [configs, setConfigs] = useState<any>({});
  const [botStatus, setBotStatus] = useState('online');
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [isSavingConfig, setIsSavingConfig] = useState(false);

  // Search and Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchField, setSearchField] = useState<'all' | 'content' | 'session_id' | 'sender'>('all');
  const [senderFilter, setSenderFilter] = useState<'all' | 'student' | 'leo_bot'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'resolved' | 'human'>('all');
  const [dateFilter, setDateFilter] = useState('');
  const [studentFilter, setStudentFilter] = useState('');
  const [studentSearchQuery, setStudentSearchQuery] = useState('');

  // Student Management State
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [studentForm, setStudentForm] = useState({
    admission_number: '',
    full_name: '',
    email: '',
    phone: '',
    course: '',
    access_code: '',
    balance: 0
  });

  // Student Profile State
  const [selectedStudentProfile, setSelectedStudentProfile] = useState<any>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isProfileLoading, setIsProfileLoading] = useState(false);

  // Admin Management State
  const [adminUsers, setAdminUsers] = useState<any[]>([]);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [adminForm, setAdminForm] = useState({ username: '', password: '', role: 'moderator' });

  // Session View State
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [sessionMessages, setSessionMessages] = useState<Log[]>([]);
  const [isSessionLoading, setIsSessionLoading] = useState(false);
  const [studentInfo, setStudentInfo] = useState('');
  const [isNotifying, setIsNotifying] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    const savedUser = localStorage.getItem('admin_user');
    if (token && savedUser) {
      setIsLoggedIn(true);
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await response.json();
      if (data.success) {
        setIsLoggedIn(true);
        setUser(data.user);
        localStorage.setItem('admin_token', data.token);
        localStorage.setItem('admin_user', JSON.stringify(data.user));
      } else {
        setLoginError(data.message);
      }
    } catch (error) {
      setLoginError('Server error. Please try again.');
    }
  };

  const fetchLogs = async () => {
    try {
      const response = await fetch('/api/admin/logs');
      const data = await response.json();
      setLogs(data);
    } catch (error) {
      console.error("Error fetching logs:", error);
    }
  };

  const fetchAdminUsers = async () => {
    try {
      const response = await fetch('/api/admin/users');
      const data = await response.json();
      setAdminUsers(data);
    } catch (error) {
      console.error("Error fetching admin users:", error);
    }
  };

  const fetchStudentProfile = async (admissionNumber: string) => {
    setIsProfileLoading(true);
    try {
      const response = await fetch(`/api/admin/student-profile/${admissionNumber}`);
      const data = await response.json();
      setSelectedStudentProfile(data);
      setIsProfileModalOpen(true);
    } catch (error) {
      console.error("Error fetching student profile:", error);
    } finally {
      setIsProfileLoading(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(adminForm)
      });
      const data = await response.json();
      if (data.success) {
        fetchAdminUsers();
        setIsAdminModalOpen(false);
        setAdminForm({ username: '', password: '', role: 'moderator' });
      } else {
        alert(data.message);
      }
    } catch (error) {
      console.error("Error saving admin:", error);
    }
  };

  const deleteAdmin = async (id: number) => {
    if (!confirm('Are you sure you want to delete this admin?')) return;
    try {
      await fetch(`/api/admin/users/${id}`, { method: 'DELETE' });
      fetchAdminUsers();
    } catch (error) {
      console.error("Error deleting admin:", error);
    }
  };

  const fetchPayments = async () => {
    try {
      const response = await fetch('/api/admin/payments');
      const data = await response.json();
      setPayments(data);
    } catch (error) {
      console.error("Error fetching payments:", error);
    }
  };

  const fetchPaymentCallbacks = async () => {
    try {
      const response = await fetch('/api/admin/payment-callbacks');
      const data = await response.json();
      setPaymentCallbacks(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error fetching payment callback audit:", error);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/admin/stats');
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error("Error fetching stats:", error);
    }
  };

  const fetchConfigs = async () => {
    try {
      const response = await fetch('/api/admin/config');
      const data = await response.json();
      setConfigs(data);
      if (data.bot_status) setBotStatus(data.bot_status);
    } catch (error) {
      console.error("Error fetching configs:", error);
    }
  };

  const fetchStudents = async (search?: string) => {
    try {
      const url = search ? `/api/admin/students?search=${encodeURIComponent(search)}` : '/api/admin/students';
      const response = await fetch(url);
      const data = await response.json();
      setStudents(data);
    } catch (error) {
      console.error("Error fetching students:", error);
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (activeTab === 'students') {
        fetchStudents(studentSearchQuery);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [studentSearchQuery, activeTab]);

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingStudent ? `/api/admin/students/${editingStudent.id}` : '/api/admin/students';
    const method = editingStudent ? 'PUT' : 'POST';

    try {
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(studentForm)
      });
      const data = await response.json();
      if (data.success) {
        fetchStudents();
        setIsStudentModalOpen(false);
        setEditingStudent(null);
        setStudentForm({
          admission_number: '',
          full_name: '',
          email: '',
          phone: '',
          course: '',
          access_code: '',
          balance: 0
        });
      } else {
        alert(data.message);
      }
    } catch (error) {
      console.error("Error saving student:", error);
    }
  };

  const deleteStudent = async (id: number) => {
    if (!confirm('Are you sure you want to delete this student?')) return;
    try {
      await fetch(`/api/admin/students/${id}`, { method: 'DELETE' });
      fetchStudents();
    } catch (error) {
      console.error("Error deleting student:", error);
    }
  };

  const fetchSessionMessages = async (sessionId: string) => {
    setIsSessionLoading(true);
    try {
      const response = await fetch(`/api/admin/session/${sessionId}`);
      const data = await response.json();
      setSessionMessages(data.messages);
      if (data.student_info) {
        setStudentInfo(data.student_info);
      } else {
        setStudentInfo('');
      }
    } catch (error) {
      console.error("Error fetching session messages:", error);
    } finally {
      setIsSessionLoading(false);
    }
  };

  const handleNotifyStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSessionId || !studentInfo.trim()) return;
    
    setIsNotifying(true);
    try {
      const response = await fetch('/api/admin/notify-staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: selectedSessionId, studentInfo })
      });
      const data = await response.json();
      if (data.success) {
        alert('Staff notified successfully!');
        setStudentInfo('');
      }
    } catch (error) {
      console.error("Error notifying staff:", error);
    } finally {
      setIsNotifying(false);
    }
  };

  const toggleBot = async () => {
    const newStatus = botStatus === 'online' ? 'offline' : 'online';
    try {
      await fetch('/api/admin/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ configs: { bot_status: newStatus } })
      });
      setBotStatus(newStatus);
      setConfigs(prev => ({ ...prev, bot_status: newStatus }));
    } catch (error) {
      console.error("Error toggling bot:", error);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingConfig(true);
    try {
      const response = await fetch('/api/admin/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ configs })
      });
      const data = await response.json();
      if (data.success) {
        alert('Settings saved successfully!');
        if (configs.bot_status) setBotStatus(configs.bot_status);
      }
    } catch (error) {
      console.error("Error saving config:", error);
    } finally {
      setIsSavingConfig(false);
    }
  };

  useEffect(() => {
    if (isLoggedIn) {
      const initDashboard = async () => {
        setIsLoading(true);
        const tasks = [fetchLogs(), fetchStudents(), fetchStats(), fetchConfigs(), fetchPayments(), fetchPaymentCallbacks()];
        if (user?.role === 'super_admin') {
          tasks.push(fetchAdminUsers());
        }
        await Promise.all(tasks);
        setIsLoading(false);
      };
      initDashboard();
      
      // Establish WebSocket connection for real-time updates
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}`;
      const socket = new WebSocket(wsUrl);

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'NEW_MESSAGE') {
            setLogs((prevLogs) => {
              // Avoid duplicates if any
              if (prevLogs.some(log => log.id === data.payload.id)) return prevLogs;
              return [data.payload, ...prevLogs];
            });
            
            // If viewing this session, update it too
            if (selectedSessionId === data.payload.session_id) {
              setSessionMessages(prev => [...prev, data.payload]);
            }
          }
        } catch (err) {
          console.error("WebSocket message error:", err);
        }
      };

      socket.onclose = () => {
        console.log('WebSocket connection closed');
      };

      return () => {
        socket.close();
      };
    }
  }, [isLoggedIn, selectedSessionId]);

  const filteredLogs = logs.filter(log => {
    let matchesSearch = false;
    const query = searchQuery.toLowerCase();
    
    if (searchField === 'all') {
      matchesSearch = log.content.toLowerCase().includes(query) || 
                      log.session_id.toLowerCase().includes(query) ||
                      (log.student_info && log.student_info.toLowerCase().includes(query));
    } else if (searchField === 'content') {
      matchesSearch = log.content.toLowerCase().includes(query);
    } else if (searchField === 'session_id') {
      matchesSearch = log.session_id.toLowerCase().includes(query);
    } else if (searchField === 'sender') {
      matchesSearch = log.sender.toLowerCase().includes(query);
    }

    const matchesSender = senderFilter === 'all' || log.sender === senderFilter;
    const matchesStatus = statusFilter === 'all' || 
                         (statusFilter === 'human' && log.needs_human === 1) ||
                         (statusFilter === 'resolved' && log.needs_human === 0);
    const matchesDate = !dateFilter || log.timestamp.startsWith(dateFilter);
    const matchesStudent = !studentFilter || (log.student_info && log.student_info.toLowerCase().includes(studentFilter.toLowerCase()));
    
    return matchesSearch && matchesSender && matchesStatus && matchesDate && matchesStudent;
  });

  const downloadCSV = () => {
    const headers = ['ID', 'Session ID', 'Sender', 'Content', 'Status', 'Timestamp'];
    const rows = filteredLogs.map(log => [
      log.id,
      log.session_id,
      log.sender,
      `"${log.content.replace(/"/g, '""')}"`,
      log.needs_human ? 'Human Req' : 'Resolved',
      log.timestamp
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `cuk_chat_logs_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-cuk-gray flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-cuk-white rounded-3xl shadow-2xl overflow-hidden border border-black/5">
          <div className="bg-cuk-green p-8 text-center">
            <div className="w-16 h-16 bg-cuk-gold rounded-full flex items-center justify-center mx-auto mb-4">
              <Lock className="text-cuk-green w-8 h-8" />
            </div>
            <h2 className="text-cuk-white text-2xl font-black">Admin Portal</h2>
            <p className="text-cuk-gold text-sm font-medium uppercase tracking-widest mt-1">The Co-operative University of Kenya</p>
          </div>
          <form onSubmit={handleLogin} className="p-8 space-y-6">
            {loginError && (
              <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm font-medium border border-red-100">
                {loginError}
              </div>
            )}
            <div className="space-y-2">
              <label className="text-[10px] font-black text-cuk-charcoal uppercase tracking-[0.2em]">Username</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input 
                  type="text" 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-cuk-gray border-none rounded-xl pl-10 pr-4 py-2.5 text-xs font-medium focus:ring-2 focus:ring-cuk-green/20 outline-none transition-all"
                  placeholder="admin"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-cuk-charcoal uppercase tracking-[0.2em]">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-cuk-gray border-none rounded-xl pl-10 pr-4 py-2.5 text-xs font-medium focus:ring-2 focus:ring-cuk-green/20 outline-none transition-all"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>
            <button 
              type="submit"
              className="w-full bg-cuk-green text-cuk-white py-3.5 rounded-xl font-black text-sm uppercase tracking-widest hover:bg-[#004d00] transition-all shadow-lg shadow-cuk-green/20"
            >
              Log In
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-cuk-gray overflow-hidden font-sans">
      {/* Sidebar */}
      <aside className="w-72 bg-cuk-green text-cuk-white flex flex-col shadow-2xl">
        <div className="p-8">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-cuk-gold rounded-xl flex items-center justify-center">
              <Bot className="text-cuk-green w-6 h-6" />
            </div>
            <div>
              <h2 className="font-black text-xl leading-none">LEO ADMIN</h2>
              <p className="text-cuk-gold text-[10px] font-bold tracking-widest uppercase">Controller</p>
            </div>
          </div>
          
          <nav className="space-y-2">
            <NavItem icon={<LayoutDashboard size={20} />} label="Overview" active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} />
            <NavItem icon={<MessageSquare size={20} />} label="Live Logs" active={activeTab === 'logs'} onClick={() => setActiveTab('logs')} />
            <NavItem icon={<CreditCard size={20} />} label="Payments" active={activeTab === 'payments'} onClick={() => setActiveTab('payments')} />
            <NavItem icon={<CheckCircle size={20} />} label="Payment Audit" active={activeTab === 'payment-audit'} onClick={() => setActiveTab('payment-audit')} />
            <NavItem icon={<Users size={20} />} label="Students" active={activeTab === 'students'} onClick={() => setActiveTab('students')} />
            <NavItem icon={<Users size={20} />} label="Analytics" active={activeTab === 'analytics'} onClick={() => setActiveTab('analytics')} />
            {user?.role === 'super_admin' && (
              <>
                <NavItem icon={<Users size={20} />} label="Admins" active={activeTab === 'admins'} onClick={() => setActiveTab('admins')} />
                <NavItem icon={<Settings size={20} />} label="Settings" active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} />
              </>
            )}
          </nav>
        </div>
        
        <div className="mt-auto p-8 border-t border-white/10">
          <button 
            onClick={() => {
              setIsLoggedIn(false);
              setUser(null);
              localStorage.removeItem('admin_token');
              localStorage.removeItem('admin_user');
            }}
            className="flex items-center gap-3 text-white/70 hover:text-cuk-gold transition-colors font-bold text-sm"
          >
            <LogOut size={20} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        {/* Header */}
        <header className="bg-cuk-white border-b border-black/5 px-8 py-4 flex justify-between items-center sticky top-0 z-10">
          <div>
            <h1 className="text-lg font-black text-cuk-charcoal uppercase tracking-tight">
              {activeTab === 'overview' ? 'Dashboard Overview' : 
               activeTab === 'logs' ? 'Live Conversation Logs' : 
               activeTab === 'payments' ? 'Fee Payments & Transactions' :
               activeTab === 'payment-audit' ? 'Payment Callback Audit' :
               activeTab === 'students' ? 'Student Management' :
               activeTab === 'analytics' ? 'System Analytics' : 
               activeTab === 'admins' ? 'Admin Management' : 'Settings'}
            </h1>
            <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest">
              {user?.username} ({user?.role}) • Monitoring CUK AI Assistant Activity
            </p>
          </div>
          
          <div className="flex items-center gap-4">
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest ${botStatus === 'online' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
              <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${botStatus === 'online' ? 'bg-green-500' : 'bg-red-500'}`}></div>
              Bot Status: {botStatus}
            </div>
            <button 
              onClick={toggleBot}
              className={`p-2 rounded-xl transition-all ${botStatus === 'online' ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-green-50 text-green-600 hover:bg-green-100'}`}
              title={botStatus === 'online' ? 'Turn Bot OFF' : 'Turn Bot ON'}
            >
              <Power size={20} />
            </button>
          </div>
        </header>

        <div className="p-8">
          {activeTab === 'overview' && (
            <div className="space-y-8">
              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard label="Total Messages" value={stats?.totalMessages?.toString() || '0'} icon={<MessageSquare className="text-cuk-green" />} />
                <StatCard label="Active Students" value={stats?.totalStudents?.toString() || '0'} icon={<Users className="text-cuk-green" />} />
                <StatCard label="Total Revenue" value={`KES ${stats?.totalRevenue?.toLocaleString() || '0'}`} icon={<CreditCard className="text-cuk-green" />} />
                <StatCard label="Admission Req" value={stats?.admissionsRequests?.toString() || '0'} icon={<UserPlus className="text-cuk-green" />} />
              </div>

              {/* Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-cuk-white p-8 rounded-3xl shadow-sm border border-black/5">
                  <h3 className="text-lg font-black text-cuk-charcoal mb-6">Chat Volume (Last 7 Days)</h3>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={stats?.volumeData || []}>
                        <defs>
                          <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#006400" stopOpacity={0.1}/>
                            <stop offset="95%" stopColor="#006400" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#999' }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#999' }} />
                        <Tooltip 
                          contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                        />
                        <Area type="monotone" dataKey="value" stroke="#006400" strokeWidth={3} fillOpacity={1} fill="url(#colorValue)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-cuk-white p-8 rounded-3xl shadow-sm border border-black/5">
                  <h3 className="text-lg font-black text-cuk-charcoal mb-6">Top Query Categories</h3>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={stats?.categories || []}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {stats?.categories?.map((entry: any, index: number) => (
                            <Cell key={`cell-${index}`} fill={['#006400', '#FFD700', '#333333', '#F3F4F7', '#888'][index % 5]} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="flex flex-wrap justify-center gap-4 mt-4">
                      {stats?.categories?.map((cat: any, i: number) => (
                        <div key={i} className="flex items-center gap-1.5">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: ['#006400', '#FFD700', '#333333', '#F3F4F7', '#888'][i % 5] }}></div>
                          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{cat.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="space-y-8">
              <div className="bg-cuk-white p-8 rounded-3xl shadow-sm border border-black/5">
                <h3 className="text-lg font-black text-cuk-charcoal mb-6">Detailed Query Analysis</h3>
                <div className="h-96">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats?.categories || []}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#999' }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#999' }} />
                      <Tooltip 
                        cursor={{ fill: '#f8f9fa' }}
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                      />
                      <Bar dataKey="value" fill="#006400" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-cuk-white p-8 rounded-3xl shadow-sm border border-black/5">
                  <h3 className="text-lg font-black text-cuk-charcoal mb-4">System Health</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-cuk-gray rounded-xl">
                      <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Bot Status</span>
                      <span className={cn("text-xs font-black", configs.bot_status === 'online' ? "text-green-500" : "text-red-500")}>
                        {configs.bot_status === 'online' ? 'Online' : 'Offline'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-cuk-gray rounded-xl">
                      <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Database</span>
                      <span className="text-xs font-black text-green-500">Connected</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-cuk-gray rounded-xl">
                      <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">API Health</span>
                      <span className="text-xs font-black text-green-500">Healthy</span>
                    </div>
                  </div>
                </div>
                <div className="bg-cuk-white p-8 rounded-3xl shadow-sm border border-black/5">
                  <h3 className="text-lg font-black text-cuk-charcoal mb-4">Recent Notifications</h3>
                  <div className="space-y-3">
                    {logs.filter(l => l.needs_human).slice(0, 4).map((log, i) => (
                      <div key={i} className="flex items-center gap-3 p-3 bg-red-50 rounded-xl border border-red-100">
                        <AlertCircle className="text-red-500 w-4 h-4" />
                        <div className="flex-1">
                          <p className="text-xs font-bold text-red-700">Human Intervention Required</p>
                          <p className="text-[10px] text-red-600 line-clamp-1">{log.content}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="max-w-2xl mx-auto bg-cuk-white p-8 rounded-3xl shadow-sm border border-black/5">
              <h3 className="text-lg font-black text-cuk-charcoal mb-6">System Configuration</h3>
              <form onSubmit={handleSaveConfig} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Bot Status</label>
                  <select 
                    value={configs.bot_status || 'online'}
                    onChange={(e) => setConfigs({ ...configs, bot_status: e.target.value })}
                    className="w-full bg-cuk-gray border-none rounded-xl px-4 py-3 text-sm font-bold outline-none focus:ring-2 focus:ring-cuk-green/20"
                  >
                    <option value="online">Online (Active)</option>
                    <option value="offline">Offline (Maintenance)</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Gemini API Key</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input 
                      type="password" 
                      value={configs.gemini_api_key || ''}
                      onChange={(e) => setConfigs({ ...configs, gemini_api_key: e.target.value })}
                      className="w-full bg-cuk-gray border-none rounded-xl pl-10 pr-4 py-3 text-sm font-mono outline-none focus:ring-2 focus:ring-cuk-green/20"
                      placeholder="Enter Gemini API Key..."
                    />
                  </div>
                  <p className="text-[9px] text-gray-400 font-medium">This key is stored securely in the database and overrides the environment variable.</p>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">M-Pesa Consumer Key</label>
                  <input 
                    type="text" 
                    value={configs.mpesa_consumer_key || ''}
                    onChange={(e) => setConfigs({ ...configs, mpesa_consumer_key: e.target.value })}
                    className="w-full bg-cuk-gray border-none rounded-xl px-4 py-3 text-sm font-mono outline-none focus:ring-2 focus:ring-cuk-green/20"
                    placeholder="Consumer Key..."
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">M-Pesa Consumer Secret</label>
                  <input 
                    type="password" 
                    value={configs.mpesa_consumer_secret || ''}
                    onChange={(e) => setConfigs({ ...configs, mpesa_consumer_secret: e.target.value })}
                    className="w-full bg-cuk-gray border-none rounded-xl px-4 py-3 text-sm font-mono outline-none focus:ring-2 focus:ring-cuk-green/20"
                    placeholder="Consumer Secret..."
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">M-Pesa Shortcode</label>
                    <input 
                      type="text" 
                      value={configs.mpesa_shortcode || ''}
                      onChange={(e) => setConfigs({ ...configs, mpesa_shortcode: e.target.value })}
                      className="w-full bg-cuk-gray border-none rounded-xl px-4 py-3 text-sm font-mono outline-none focus:ring-2 focus:ring-cuk-green/20"
                      placeholder="174379"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">M-Pesa Environment</label>
                    <select
                      value={configs.mpesa_env || 'sandbox'}
                      onChange={(e) => setConfigs({ ...configs, mpesa_env: e.target.value })}
                      className="w-full bg-cuk-gray border-none rounded-xl px-4 py-3 text-sm font-bold outline-none focus:ring-2 focus:ring-cuk-green/20"
                    >
                      <option value="sandbox">Sandbox</option>
                      <option value="production">Production</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">M-Pesa Passkey</label>
                  <input 
                    type="password" 
                    value={configs.mpesa_passkey || ''}
                    onChange={(e) => setConfigs({ ...configs, mpesa_passkey: e.target.value })}
                    className="w-full bg-cuk-gray border-none rounded-xl px-4 py-3 text-sm font-mono outline-none focus:ring-2 focus:ring-cuk-green/20"
                    placeholder="Daraja passkey..."
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Public App URL</label>
                  <input
                    type="url"
                    value={configs.public_base_url || ''}
                    onChange={(e) => setConfigs({ ...configs, public_base_url: e.target.value })}
                    className="w-full bg-cuk-gray border-none rounded-xl px-4 py-3 text-sm font-mono outline-none focus:ring-2 focus:ring-cuk-green/20"
                    placeholder="https://your-ngrok-domain.ngrok-free.app"
                  />
                  <p className="text-[9px] text-gray-400 font-medium">Use your ngrok HTTPS URL here. The server will append /api/payment/callback when a separate callback URL is not set.</p>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">M-Pesa Callback URL</label>
                  <input 
                    type="url" 
                    value={configs.mpesa_callback_url || ''}
                    onChange={(e) => setConfigs({ ...configs, mpesa_callback_url: e.target.value })}
                    className="w-full bg-cuk-gray border-none rounded-xl px-4 py-3 text-sm font-mono outline-none focus:ring-2 focus:ring-cuk-green/20"
                    placeholder="https://your-domain.com/api/payment/callback"
                  />
                  <p className="text-[9px] text-gray-400 font-medium">Daraja must call the API callback endpoint. Use a public HTTPS URL in production.</p>
                </div>

                <div className="pt-4">
                  <button 
                    type="submit"
                    disabled={isSavingConfig}
                    className="w-full bg-cuk-green text-cuk-white py-4 rounded-xl font-black text-sm uppercase tracking-widest hover:bg-[#004d00] transition-all shadow-lg shadow-cuk-green/20 disabled:opacity-50"
                  >
                    {isSavingConfig ? 'Saving...' : 'Save Configuration'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'logs' && (
            <div className="bg-cuk-white rounded-3xl shadow-sm border border-black/5 overflow-hidden">
              <div className="p-6 border-b border-black/5 space-y-4">
                <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <select 
                      value={searchField}
                      onChange={(e) => setSearchField(e.target.value as any)}
                      className="bg-cuk-gray border-none rounded-xl px-3 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-cuk-green"
                    >
                      <option value="all">All Fields</option>
                      <option value="content">Content</option>
                      <option value="session_id">Session ID</option>
                      <option value="sender">Sender</option>
                    </select>
                    <div className="relative flex-1 sm:w-80">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <input 
                        type="text" 
                        placeholder="Search messages..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-cuk-gray border-none rounded-xl pl-10 pr-4 py-2 text-sm outline-none focus:ring-2 focus:ring-cuk-green transition-all"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2 w-full sm:w-auto">
                    <button 
                      onClick={downloadCSV}
                      className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-cuk-green text-cuk-white rounded-xl text-sm font-bold hover:bg-[#004d00] transition-all shadow-md"
                    >
                      <Download size={16} /> Export CSV
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Sender:</span>
                    <select 
                      value={senderFilter}
                      onChange={(e) => setSenderFilter(e.target.value as any)}
                      className="bg-cuk-gray border-none rounded-lg px-3 py-1.5 text-xs font-bold outline-none focus:ring-1 focus:ring-cuk-green"
                    >
                      <option value="all">All Senders</option>
                      <option value="student">Student</option>
                      <option value="leo_bot">Leo Bot</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Status:</span>
                    <select 
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as any)}
                      className="bg-cuk-gray border-none rounded-lg px-3 py-1.5 text-xs font-bold outline-none focus:ring-1 focus:ring-cuk-green"
                    >
                      <option value="all">All Status</option>
                      <option value="resolved">Resolved</option>
                      <option value="human">Human Req</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Date:</span>
                    <input 
                      type="date"
                      value={dateFilter}
                      onChange={(e) => setDateFilter(e.target.value)}
                      className="bg-cuk-gray border-none rounded-lg px-3 py-1.5 text-xs font-bold outline-none focus:ring-1 focus:ring-cuk-green"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Student/Phone:</span>
                    <input 
                      type="text"
                      placeholder="Filter by ID/Phone..."
                      value={studentFilter}
                      onChange={(e) => setStudentFilter(e.target.value)}
                      className="bg-cuk-gray border-none rounded-lg px-3 py-1.5 text-xs font-bold outline-none focus:ring-1 focus:ring-cuk-green w-40"
                    />
                  </div>

                  {(searchQuery || senderFilter !== 'all' || statusFilter !== 'all' || dateFilter || studentFilter) && (
                    <button 
                      onClick={() => {
                        setSearchQuery('');
                        setSenderFilter('all');
                        setStatusFilter('all');
                        setDateFilter('');
                        setStudentFilter('');
                      }}
                      className="text-[10px] font-black text-red-500 uppercase tracking-widest hover:underline"
                    >
                      Clear Filters
                    </button>
                  )}
                </div>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-gray-50 text-xs font-black text-gray-500 uppercase tracking-widest">
                      <th className="px-6 py-4">Session</th>
                      <th className="px-6 py-4">Sender</th>
                      <th className="px-6 py-4">Message Content</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4">Timestamp</th>
                      <th className="px-6 py-4">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5">
                    {filteredLogs.map((log) => (
                      <tr key={log.id} className={`hover:bg-gray-50 transition-colors group ${log.needs_human ? 'bg-red-50/50' : ''}`}>
                        <td className="px-6 py-4 text-sm font-mono text-gray-400">{log.session_id}</td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                            log.sender === 'student' ? 'bg-blue-100 text-blue-700' : 'bg-cuk-green/10 text-cuk-green'
                          }`}>
                            {log.sender === 'student' ? 'Student' : 'Leo Bot'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm text-cuk-charcoal line-clamp-1 max-w-md">{log.content}</p>
                        </td>
                        <td className="px-6 py-4">
                          {log.needs_human ? (
                            <span className="px-2 py-1 bg-red-100 text-red-600 text-[10px] font-black rounded-lg uppercase animate-pulse">
                              Human Req
                            </span>
                          ) : (
                            <span className="px-2 py-1 bg-green-100 text-green-600 text-[10px] font-black rounded-lg uppercase">
                              Resolved
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {new Date(log.timestamp).toLocaleString()}
                        </td>
                        <td className="px-6 py-4">
                          <button 
                            onClick={() => {
                              setSelectedSessionId(log.session_id);
                              fetchSessionMessages(log.session_id);
                            }}
                            className="text-cuk-green hover:text-[#004d00] font-bold text-xs flex items-center gap-1"
                          >
                            View <ChevronRight size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'payments' && (
            <div className="bg-cuk-white rounded-3xl shadow-sm border border-black/5 overflow-hidden">
              <div className="p-6 border-b border-black/5 flex justify-between items-center">
                <h3 className="text-lg font-black text-cuk-charcoal">Transaction History</h3>
                <div className="flex items-center gap-2">
                  <div className="bg-cuk-gray px-3 py-1.5 rounded-xl flex items-center gap-2">
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Total Success</span>
                    <span className="text-xs font-black text-cuk-green">KES {stats?.totalRevenue?.toLocaleString() || '0'}</span>
                  </div>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-gray-50 text-xs font-black text-gray-500 uppercase tracking-widest">
                      <th className="px-6 py-4">Student</th>
                      <th className="px-6 py-4">Amount</th>
                      <th className="px-6 py-4">Reference</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4">Phone</th>
                      <th className="px-6 py-4">Timestamp</th>
                      <th className="px-6 py-4">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5">
                    {payments.map((payment) => (
                      <tr key={payment.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="text-sm font-bold text-cuk-charcoal">{payment.full_name}</span>
                            <span className="text-[10px] text-gray-400 font-bold uppercase">{payment.admission_number}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm font-black text-cuk-charcoal">KES {payment.amount.toLocaleString()}</td>
                        <td className="px-6 py-4 text-sm font-mono text-cuk-green">{friendlyPaymentRef(payment.mpesa_receipt || payment.reference || payment.checkout_request_id)}</td>
                        <td className="px-6 py-4">
                          <span className={cn(
                            "px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest",
                            payment.status === 'success' ? "bg-green-100 text-green-700" :
                            payment.status === 'pending' ? "bg-yellow-100 text-yellow-700" :
                            "bg-red-100 text-red-700"
                          )}>
                            {payment.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">{payment.phone}</td>
                        <td className="px-6 py-4 text-sm text-gray-500">{new Date(payment.timestamp).toLocaleString()}</td>
                        <td className="px-6 py-4">
                          {payment.status === 'success' && (
                            <a 
                              href={`/api/student/receipt/download/${payment.id}`}
                              className="bg-cuk-green/10 text-cuk-green hover:bg-cuk-green hover:text-white px-3 py-1.5 rounded-lg font-bold text-[10px] uppercase tracking-widest flex items-center gap-1.5 transition-all inline-flex"
                              download
                            >
                              <Download size={12} /> Download Receipt
                            </a>
                          )}
                        </td>
                      </tr>
                    ))}
                    {payments.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-6 py-12 text-center text-gray-400 font-bold italic">No transactions found</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'payment-audit' && (
            <div className="bg-cuk-white rounded-3xl shadow-sm border border-black/5 overflow-hidden">
              <div className="p-6 border-b border-black/5 flex flex-col sm:flex-row justify-between gap-4 sm:items-center">
                <div>
                  <h3 className="text-lg font-black text-cuk-charcoal">Callback Audit Trail</h3>
                  <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Server callbacks received from M-Pesa</p>
                </div>
                <button
                  onClick={fetchPaymentCallbacks}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-cuk-gray px-4 py-2 text-[10px] font-black uppercase tracking-widest text-cuk-charcoal hover:bg-cuk-green hover:text-white transition-all"
                >
                  <RefreshCw size={14} /> Refresh
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-gray-50 text-xs font-black text-gray-500 uppercase tracking-widest">
                      <th className="px-6 py-4">Student</th>
                      <th className="px-6 py-4">Amount</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4">Tracking</th>
                      <th className="px-6 py-4">Receipt</th>
                      <th className="px-6 py-4">Callback Time</th>
                      <th className="px-6 py-4">Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5">
                    {paymentCallbacks.map((callback) => (
                      <tr key={callback.id} className="hover:bg-gray-50 transition-colors align-top">
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="text-sm font-bold text-cuk-charcoal">{callback.full_name || 'Unknown student'}</span>
                            <span className="text-[10px] text-gray-400 font-bold uppercase">{callback.admission_number || 'N/A'}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm font-black text-cuk-charcoal">KES {Number(callback.amount || 0).toLocaleString()}</td>
                        <td className="px-6 py-4">
                          <span className={cn(
                            "px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest",
                            callback.status === 'success' ? "bg-green-100 text-green-700" :
                            callback.status === 'pending' ? "bg-yellow-100 text-yellow-700" :
                            "bg-red-100 text-red-700"
                          )}>
                            {callback.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-xs font-mono text-gray-500 max-w-[220px] break-words">{friendlyPaymentRef(callback.checkout_request_id || callback.reference)}</td>
                        <td className="px-6 py-4 text-xs font-mono text-cuk-green">{callback.mpesa_receipt || 'N/A'}</td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {callback.callback_received_at ? new Date(callback.callback_received_at).toLocaleString() : 'N/A'}
                        </td>
                        <td className="px-6 py-4 text-xs text-gray-500 max-w-xs">
                          <p className="font-bold text-cuk-charcoal">{callback.result_code ?? 'N/A'}</p>
                          <p className="line-clamp-2">{callback.result_desc || 'No result description'}</p>
                        </td>
                      </tr>
                    ))}
                    {paymentCallbacks.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-6 py-12 text-center text-gray-400 font-bold italic">No callback records found</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'students' && (
            <div className="bg-cuk-white rounded-3xl shadow-sm border border-black/5 overflow-hidden">
              <div className="p-6 border-b border-black/5 flex flex-col sm:flex-row justify-between items-center gap-4">
                <div className="flex items-center gap-4 w-full sm:w-auto">
                  <h3 className="text-lg font-black text-cuk-charcoal">Enrolled Students</h3>
                  <div className="relative flex-1 sm:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input 
                      type="text" 
                      placeholder="Search by Adm No or Name..." 
                      value={studentSearchQuery}
                      onChange={(e) => setStudentSearchQuery(e.target.value)}
                      className="w-full bg-cuk-gray border-none rounded-xl pl-10 pr-4 py-2 text-xs outline-none focus:ring-2 focus:ring-cuk-green transition-all"
                    />
                  </div>
                </div>
                <button 
                  onClick={() => {
                    setEditingStudent(null);
                    setStudentForm({
                      admission_number: '',
                      full_name: '',
                      email: '',
                      phone: '',
                      course: '',
                      access_code: '',
                      balance: 0
                    });
                    setIsStudentModalOpen(true);
                  }}
                  className="bg-cuk-green text-cuk-white px-4 py-2 rounded-xl font-bold text-sm hover:bg-[#004d00] transition-all shadow-md flex items-center gap-2"
                >
                  <Users size={18} /> Enroll Student
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-gray-50 text-xs font-black text-gray-500 uppercase tracking-widest">
                      <th className="px-6 py-4">Adm No.</th>
                      <th className="px-6 py-4">Full Name</th>
                      <th className="px-6 py-4">Course</th>
                      <th className="px-6 py-4">Balance</th>
                      <th className="px-6 py-4">Access Code</th>
                      <th className="px-6 py-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5">
                    {students.map((student) => (
                      <tr key={student.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 text-sm font-bold text-cuk-green">{student.admission_number}</td>
                        <td className="px-6 py-4 text-sm font-medium text-cuk-charcoal">{student.full_name}</td>
                        <td className="px-6 py-4 text-sm text-gray-500">{student.course}</td>
                        <td className="px-6 py-4 text-sm font-black text-cuk-charcoal">KES {student.balance.toLocaleString()}</td>
                        <td className="px-6 py-4 text-sm font-mono text-gray-400">{student.access_code}</td>
                        <td className="px-6 py-4 flex justify-end gap-3">
                          <button 
                            onClick={() => fetchStudentProfile(student.admission_number)}
                            className="text-cuk-green hover:text-[#004d00] font-bold text-xs flex items-center gap-1"
                          >
                            <Eye size={14} /> Profile
                          </button>
                          <button 
                            onClick={() => {
                              setEditingStudent(student);
                              setStudentForm({
                                admission_number: student.admission_number,
                                full_name: student.full_name,
                                email: student.email,
                                phone: student.phone,
                                course: student.course,
                                access_code: student.access_code,
                                balance: student.balance
                              });
                              setIsStudentModalOpen(true);
                            }}
                            className="text-blue-600 hover:text-blue-800 font-bold text-xs"
                          >
                            Edit
                          </button>
                          <button 
                            onClick={() => deleteStudent(student.id)}
                            className="text-red-600 hover:text-red-800 font-bold text-xs"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {activeTab === 'admins' && user?.role === 'super_admin' && (
            <div className="bg-cuk-white rounded-3xl shadow-sm border border-black/5 overflow-hidden">
              <div className="p-6 border-b border-black/5 flex justify-between items-center">
                <h3 className="text-lg font-black text-cuk-charcoal">Admin User Management</h3>
                <button 
                  onClick={() => setIsAdminModalOpen(true)}
                  className="bg-cuk-green text-cuk-white px-4 py-2 rounded-xl font-bold text-sm hover:bg-[#004d00] transition-all shadow-md flex items-center gap-2"
                >
                  <Plus size={18} /> Add Admin
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-gray-50 text-xs font-black text-gray-500 uppercase tracking-widest">
                      <th className="px-6 py-4">Username</th>
                      <th className="px-6 py-4">Role</th>
                      <th className="px-6 py-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5">
                    {adminUsers.map((admin) => (
                      <tr key={admin.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 text-sm font-bold text-cuk-charcoal">{admin.username}</td>
                        <td className="px-6 py-4 text-sm">
                          <span className={cn(
                            "px-2 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                            admin.role === 'super_admin' ? "bg-purple-100 text-purple-700" : "bg-blue-100 text-blue-700"
                          )}>
                            {admin.role.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          {admin.username !== 'admin' && (
                            <button 
                              onClick={() => deleteAdmin(admin.id)}
                              className="text-red-600 hover:text-red-800 font-bold text-xs"
                            >
                              Delete
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Admin Modal */}
      {isAdminModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-cuk-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden">
            <div className="bg-cuk-green p-6 flex justify-between items-center">
              <h3 className="text-cuk-white font-black text-xl">Add New Admin</h3>
              <button onClick={() => setIsAdminModalOpen(false)} className="text-cuk-white/80 hover:text-cuk-white"><X size={24} /></button>
            </div>
            <form onSubmit={handleAdminSubmit} className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Username</label>
                <input 
                  type="text" 
                  value={adminForm.username}
                  onChange={(e) => setAdminForm({...adminForm, username: e.target.value})}
                  className="w-full bg-cuk-gray border-none rounded-xl px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-cuk-green"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Password</label>
                <input 
                  type="password" 
                  value={adminForm.password}
                  onChange={(e) => setAdminForm({...adminForm, password: e.target.value})}
                  className="w-full bg-cuk-gray border-none rounded-xl px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-cuk-green"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Role</label>
                <select 
                  value={adminForm.role}
                  onChange={(e) => setAdminForm({...adminForm, role: e.target.value})}
                  className="w-full bg-cuk-gray border-none rounded-xl px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-cuk-green"
                >
                  <option value="moderator">Moderator</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </div>
              <button 
                type="submit"
                className="w-full bg-cuk-green text-cuk-white py-3 rounded-xl font-black text-sm uppercase tracking-widest hover:bg-[#004d00] transition-all shadow-lg shadow-cuk-green/20 mt-4"
              >
                Create Admin
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Student Profile Modal */}
      {isProfileModalOpen && selectedStudentProfile && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-cuk-white w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col">
            <div className="bg-cuk-green p-6 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-cuk-gold rounded-full flex items-center justify-center text-cuk-green font-black text-xl">
                  {selectedStudentProfile.student.full_name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-cuk-white font-black text-xl">{selectedStudentProfile.student.full_name}</h3>
                  <p className="text-cuk-white/70 text-xs font-bold uppercase tracking-widest">{selectedStudentProfile.student.admission_number}</p>
                </div>
              </div>
              <button onClick={() => setIsProfileModalOpen(false)} className="text-cuk-white/80 hover:text-cuk-white"><X size={24} /></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-8">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Details */}
                <div className="space-y-6">
                  <div className="bg-cuk-gray p-6 rounded-2xl border border-black/5">
                    <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">Contact Information</h4>
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <Mail size={16} className="text-cuk-green" />
                        <span className="text-sm font-bold text-cuk-charcoal">{selectedStudentProfile.student.email}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <Phone size={16} className="text-cuk-green" />
                        <span className="text-sm font-bold text-cuk-charcoal">{selectedStudentProfile.student.phone}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <BookOpen size={16} className="text-cuk-green" />
                        <span className="text-sm font-bold text-cuk-charcoal">{selectedStudentProfile.student.course}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-cuk-gray p-6 rounded-2xl border border-black/5">
                    <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">Financial Overview</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-gray-500">Current Balance</span>
                        <span className="text-lg font-black text-cuk-charcoal">KES {selectedStudentProfile.student.balance.toLocaleString()}</span>
                      </div>
                      <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                        <div className="bg-cuk-green h-full" style={{ width: '65%' }}></div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Middle Column: Payment History */}
                <div className="lg:col-span-2 space-y-6">
                  <div className="bg-cuk-white rounded-2xl border border-black/5 overflow-hidden">
                    <div className="p-4 bg-gray-50 border-b border-black/5 flex justify-between items-center">
                      <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Payment History</h4>
                      <CreditCard size={16} className="text-gray-400" />
                    </div>
                    <div className="max-h-60 overflow-y-auto">
                      <table className="w-full text-left">
                        <thead className="bg-gray-50/50 sticky top-0">
                          <tr className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                            <th className="px-4 py-3">Date</th>
                            <th className="px-4 py-3">Ref</th>
                            <th className="px-4 py-3">Amount</th>
                            <th className="px-4 py-3">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/5">
                          {selectedStudentProfile.receipts.map((receipt: any) => (
                            <tr key={receipt.id} className="text-xs">
                              <td className="px-4 py-3 font-medium text-gray-500">{new Date(receipt.timestamp).toLocaleDateString()}</td>
                              <td className="px-4 py-3 font-mono text-cuk-green">{friendlyPaymentRef(receipt.mpesa_receipt || receipt.reference || receipt.checkout_request_id)}</td>
                              <td className="px-4 py-3 font-black text-cuk-charcoal">KES {receipt.amount.toLocaleString()}</td>
                              <td className="px-4 py-3">
                                <span className={cn(
                                  "px-2 py-0.5 rounded-full text-[9px] font-black uppercase",
                                  receipt.status === 'success' ? "bg-green-100 text-green-700" :
                                  receipt.status === 'pending' ? "bg-yellow-100 text-yellow-700" :
                                  "bg-red-100 text-red-700"
                                )}>
                                  {receipt.status || 'pending'}
                                </span>
                              </td>
                            </tr>
                          ))}
                          {selectedStudentProfile.receipts.length === 0 && (
                            <tr>
                              <td colSpan={4} className="px-4 py-8 text-center text-gray-400 font-bold italic">No payment records found</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="bg-cuk-white rounded-2xl border border-black/5 overflow-hidden">
                    <div className="p-4 bg-gray-50 border-b border-black/5 flex justify-between items-center">
                      <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Chat Interactions</h4>
                      <MessageSquare size={16} className="text-gray-400" />
                    </div>
                    <div className="max-h-80 overflow-y-auto p-4 space-y-4">
                      {selectedStudentProfile.chatHistory.map((msg: any, i: number) => (
                        <div key={i} className={cn(
                          "p-3 rounded-2xl max-w-[85%] text-xs",
                          msg.sender === 'student' ? "bg-cuk-gray ml-auto text-cuk-charcoal" : "bg-cuk-green/10 mr-auto text-cuk-green"
                        )}>
                          <p className="font-medium">{msg.content}</p>
                          <p className="text-[9px] mt-1 opacity-50 font-bold">{new Date(msg.timestamp).toLocaleString()}</p>
                        </div>
                      ))}
                      {selectedStudentProfile.chatHistory.length === 0 && (
                        <div className="text-center py-8 text-gray-400 font-bold italic">No chat history found</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Student Modal */}
      {isStudentModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-cuk-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden">
            <div className="bg-cuk-green p-6 flex justify-between items-center">
              <h3 className="text-cuk-white font-black text-xl">{editingStudent ? 'Edit Student' : 'Enroll New Student'}</h3>
              <button onClick={() => setIsStudentModalOpen(false)} className="text-cuk-white/80 hover:text-cuk-white"><X size={24} /></button>
            </div>
            <form onSubmit={handleStudentSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Admission No.</label>
                  <input 
                    type="text" 
                    disabled={!!editingStudent}
                    value={studentForm.admission_number}
                    onChange={(e) => setStudentForm({...studentForm, admission_number: e.target.value})}
                    className="w-full bg-cuk-gray border-none rounded-xl px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-cuk-green disabled:opacity-50"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Access Code (4 Digits)</label>
                  <input 
                    type="text" 
                    maxLength={4}
                    value={studentForm.access_code}
                    onChange={(e) => setStudentForm({...studentForm, access_code: e.target.value})}
                    className="w-full bg-cuk-gray border-none rounded-xl px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-cuk-green"
                    required
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Full Name</label>
                <input 
                  type="text" 
                  value={studentForm.full_name}
                  onChange={(e) => setStudentForm({...studentForm, full_name: e.target.value})}
                  className="w-full bg-cuk-gray border-none rounded-xl px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-cuk-green"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Course</label>
                <input 
                  type="text" 
                  value={studentForm.course}
                  onChange={(e) => setStudentForm({...studentForm, course: e.target.value})}
                  className="w-full bg-cuk-gray border-none rounded-xl px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-cuk-green"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Email</label>
                  <input 
                    type="email" 
                    value={studentForm.email}
                    onChange={(e) => setStudentForm({...studentForm, email: e.target.value})}
                    className="w-full bg-cuk-gray border-none rounded-xl px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-cuk-green"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Phone</label>
                  <input 
                    type="text" 
                    value={studentForm.phone}
                    onChange={(e) => setStudentForm({...studentForm, phone: e.target.value})}
                    className="w-full bg-cuk-gray border-none rounded-xl px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-cuk-green"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Fee Balance (KES)</label>
                <input 
                  type="number" 
                  value={studentForm.balance}
                  onChange={(e) => setStudentForm({...studentForm, balance: Number(e.target.value)})}
                  className="w-full bg-cuk-gray border-none rounded-xl px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-cuk-green"
                />
              </div>
              <button 
                type="submit"
                className="w-full bg-cuk-green text-cuk-white py-3 rounded-xl font-black text-lg hover:bg-[#004d00] transition-all shadow-lg mt-4"
              >
                {editingStudent ? 'Update Student' : 'Enroll Student'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Session View Modal */}
      {selectedSessionId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-cuk-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-cuk-green p-6 flex justify-between items-center">
              <div>
                <h3 className="text-cuk-white font-black text-xl">Session Context</h3>
                <p className="text-cuk-gold text-[10px] font-bold tracking-widest uppercase">ID: {selectedSessionId}</p>
              </div>
              <button 
                onClick={() => setSelectedSessionId(null)}
                className="text-cuk-white/80 hover:text-cuk-white transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-cuk-gray/30">
              {studentInfo && (
                <div className="bg-cuk-gold/20 border border-cuk-gold/30 p-4 rounded-2xl mb-4 flex items-center gap-3">
                  <AlertCircle className="text-cuk-green" size={20} />
                  <div>
                    <p className="text-xs font-black text-cuk-green uppercase tracking-widest">Student Contact Info</p>
                    <p className="text-sm font-bold text-cuk-charcoal">{studentInfo}</p>
                  </div>
                </div>
              )}
              {isSessionLoading ? (
                <div className="flex items-center justify-center py-12">
                  <RefreshCw className="animate-spin text-cuk-green" size={32} />
                </div>
              ) : (
                sessionMessages.map((msg) => (
                  <div key={msg.id} className={`flex ${msg.sender === 'student' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] p-4 rounded-2xl shadow-sm ${
                      msg.sender === 'student' 
                        ? 'bg-cuk-white text-cuk-charcoal rounded-tr-none border border-black/5' 
                        : 'bg-cuk-green text-cuk-white rounded-tl-none'
                    }`}>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-[8px] font-black uppercase tracking-widest ${msg.sender === 'student' ? 'text-gray-400' : 'text-cuk-gold'}`}>
                          {msg.sender === 'student' ? 'Student' : 'Leo Bot'}
                        </span>
                        <span className="text-[8px] text-gray-400 font-medium">
                          {new Date(msg.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed">{msg.content}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Staff Notification Section */}
            {sessionMessages.some(m => m.needs_human === 1) && (
              <div className="p-6 border-t border-black/5 bg-cuk-white">
                <h4 className="text-xs font-black text-cuk-charcoal uppercase tracking-widest mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
                  Escalation Required
                </h4>
                <form onSubmit={handleNotifyStaff} className="flex gap-2">
                  <input 
                    type="text" 
                    value={studentInfo}
                    onChange={(e) => setStudentInfo(e.target.value)}
                    placeholder="Enter Student ID or Phone Number to notify staff..."
                    className="flex-1 bg-cuk-gray border-none rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-cuk-green transition-all"
                    required
                  />
                  <button 
                    type="submit"
                    disabled={isNotifying || !studentInfo.trim()}
                    className="bg-cuk-green text-cuk-white px-6 py-3 rounded-xl font-bold text-sm hover:bg-[#004d00] transition-all shadow-md disabled:opacity-50"
                  >
                    {isNotifying ? 'Notifying...' : 'Notify Staff'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function NavItem({ icon, label, active = false, onClick }: { icon: React.ReactNode, label: string, active?: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl transition-all ${
        active 
          ? 'bg-cuk-gold text-cuk-green font-black shadow-lg scale-[1.02]' 
          : 'text-white/70 hover:bg-white/10 hover:text-white'
      }`}
    >
      <div className={active ? 'text-cuk-green' : 'text-white/70'}>{icon}</div>
      <span className="text-xs uppercase tracking-widest font-black">{label}</span>
      {active && <ChevronRight size={14} className="ml-auto" />}
    </button>
  );
}

function StatCard({ label, value, icon }: { label: string, value: string, icon: React.ReactNode }) {
  return (
    <div className="bg-cuk-white p-5 rounded-2xl shadow-sm border border-black/5 hover:shadow-md transition-all">
      <div className="flex items-center justify-between mb-3">
        <div className="p-2.5 bg-cuk-gray rounded-xl">{icon}</div>
      </div>
      <p className="text-[9px] text-gray-400 font-black uppercase tracking-[0.2em] mb-1">{label}</p>
      <h4 className="text-xl font-black text-cuk-charcoal">{value}</h4>
    </div>
  );
}

function friendlyPaymentRef(value?: string) {
  if (!value) return 'Pending confirmation';
  if (value.startsWith('ws_CO_')) return `Tracking #${value.slice(-6)}`;
  return value;
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
