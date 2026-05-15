import React, { useState } from 'react';
import { User, Mail, Phone, BookOpen, Lock, CheckCircle, ArrowRight, GraduationCap } from 'lucide-react';

export default function AdmissionsPage() {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    course: '',
    accessCode: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successData, setSuccessData] = useState<any>(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/student/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (data.success) {
        setSuccessData(data);
      } else {
        setError(data.message);
      }
    } catch (e) {
      setError('Server error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (successData) {
    return (
      <div className="pt-32 pb-20 px-4 sm:px-8 max-w-3xl mx-auto text-center">
        <div className="bg-white p-12 rounded-[40px] shadow-2xl border border-black/5 space-y-8">
          <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto shadow-inner">
            <CheckCircle className="text-green-500 w-12 h-12" />
          </div>
          <div className="space-y-4">
            <h2 className="text-3xl font-black text-cuk-green uppercase tracking-tight">Registration Successful!</h2>
            <p className="text-sm text-gray-500 font-medium leading-relaxed">
              Welcome to The Co-operative University of Kenya. Your student account has been created.
            </p>
          </div>
          <div className="bg-cuk-gray/50 p-8 rounded-3xl border border-black/5 space-y-4">
            <div className="flex justify-between items-center text-xs font-black uppercase tracking-widest text-gray-400">
              <span>Admission Number</span>
              <span className="text-cuk-green text-sm">{successData.admissionNumber}</span>
            </div>
            <div className="flex justify-between items-center text-xs font-black uppercase tracking-widest text-gray-400">
              <span>Access PIN</span>
              <span className="text-cuk-green text-sm">••••</span>
            </div>
          </div>
          <div className="pt-4">
            <a 
              href="/student-portal" 
              className="inline-flex items-center gap-3 bg-cuk-green text-cuk-white px-10 py-5 rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:bg-cuk-charcoal transition-all shadow-xl shadow-cuk-green/20"
            >
              Go to Student Portal <ArrowRight size={18} />
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-24 pb-20 px-4 sm:px-8 max-w-7xl mx-auto">
      <div className="mb-16 text-center max-w-3xl mx-auto">
        <span className="text-cuk-green font-black text-[10px] uppercase tracking-[0.4em]">Admissions 2024/2025</span>
        <h1 className="text-3xl sm:text-5xl font-black text-cuk-green mt-3 uppercase tracking-tight">Begin Your Journey</h1>
        <div className="w-20 h-2 bg-cuk-gold mt-6 mx-auto rounded-full"></div>
        <p className="text-sm text-gray-500 mt-8 font-medium leading-relaxed">
          Join a community of innovators and leaders. Complete the form below to register as a student and access your portal.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-start">
        <div className="lg:col-span-5 space-y-10">
          <div className="space-y-6">
            <h2 className="text-sm font-black text-cuk-green uppercase tracking-widest flex items-center gap-3">
              <div className="w-8 h-8 bg-cuk-green/10 rounded-lg flex items-center justify-center">
                <GraduationCap size={18} />
              </div>
              Why Choose CUK?
            </h2>
            <div className="space-y-6">
              <FeatureItem 
                title="Co-operative Excellence" 
                desc="World-class training in co-operative management and community development." 
              />
              <FeatureItem 
                title="Innovation Hub" 
                desc="State-of-the-art computing labs and research facilities for modern learning." 
              />
              <FeatureItem 
                title="Career Growth" 
                desc="Strong industry links and internship opportunities for all our students." 
              />
            </div>
          </div>

          <div className="bg-cuk-charcoal p-8 rounded-[32px] text-white shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-110"></div>
            <h3 className="text-sm font-black uppercase tracking-widest text-cuk-gold mb-4">Admissions Help</h3>
            <p className="text-xs text-white/60 mb-6 font-medium leading-relaxed">Need help with your application? Contact our dedicated admissions office.</p>
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center text-cuk-gold">
                  <Mail size={18} />
                </div>
                <div>
                  <p className="text-[9px] font-black uppercase tracking-widest text-white/40">Email Us</p>
                  <p className="text-xs font-bold">admissions@cuk.ac.ke</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center text-cuk-gold">
                  <Phone size={18} />
                </div>
                <div>
                  <p className="text-[9px] font-black uppercase tracking-widest text-white/40">Call Us</p>
                  <p className="text-xs font-bold">+254 724 311 606</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="bg-white p-8 sm:p-12 rounded-[40px] shadow-2xl border border-black/5 relative">
            <div className="absolute -top-6 -right-6 w-24 h-24 bg-cuk-gold/20 rounded-full blur-3xl"></div>
            <h3 className="text-xl font-black text-cuk-green mb-8 uppercase tracking-tight">Self Registration Form</h3>
            
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="bg-red-50 text-red-600 p-4 rounded-2xl text-xs font-bold border border-red-100">
                  {error}
                </div>
              )}
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-cuk-green/40 w-5 h-5" />
                    <input 
                      type="text" 
                      required
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      className="w-full bg-cuk-gray/40 border-2 border-transparent rounded-2xl pl-12 pr-4 py-4 text-sm font-bold focus:bg-white focus:border-cuk-green/20 outline-none transition-all"
                      placeholder="John Doe"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-cuk-green/40 w-5 h-5" />
                    <input 
                      type="email" 
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full bg-cuk-gray/40 border-2 border-transparent rounded-2xl pl-12 pr-4 py-4 text-sm font-bold focus:bg-white focus:border-cuk-green/20 outline-none transition-all"
                      placeholder="john@example.com"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Phone Number</label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-cuk-green/40 w-5 h-5" />
                    <input 
                      type="tel" 
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full bg-cuk-gray/40 border-2 border-transparent rounded-2xl pl-12 pr-4 py-4 text-sm font-bold focus:bg-white focus:border-cuk-green/20 outline-none transition-all"
                      placeholder="0712 345 678"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Select Course</label>
                  <div className="relative">
                    <BookOpen className="absolute left-4 top-1/2 -translate-y-1/2 text-cuk-green/40 w-5 h-5" />
                    <select 
                      required
                      value={formData.course}
                      onChange={(e) => setFormData({ ...formData, course: e.target.value })}
                      className="w-full bg-cuk-gray/40 border-2 border-transparent rounded-2xl pl-12 pr-4 py-4 text-sm font-bold focus:bg-white focus:border-cuk-green/20 outline-none transition-all appearance-none"
                    >
                      <option value="">Select a program...</option>
                      <option value="BSc. Software Engineering">BSc. Software Engineering</option>
                      <option value="BSc. Computer Science">BSc. Computer Science</option>
                      <option value="Bachelor of Commerce">Bachelor of Commerce</option>
                      <option value="BSc. Co-operative Business">BSc. Co-operative Business</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Create Access PIN (4 Digits)</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-cuk-green/40 w-5 h-5" />
                  <input 
                    type="password" 
                    required
                    maxLength={4}
                    value={formData.accessCode}
                    onChange={(e) => setFormData({ ...formData, accessCode: e.target.value })}
                    className="w-full bg-cuk-gray/40 border-2 border-transparent rounded-2xl pl-12 pr-4 py-4 text-sm font-bold focus:bg-white focus:border-cuk-green/20 outline-none transition-all"
                    placeholder="••••"
                  />
                </div>
              </div>

              <div className="pt-4">
                <button 
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-cuk-green text-cuk-white py-5 rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:bg-cuk-charcoal transition-all shadow-xl shadow-cuk-green/20 disabled:opacity-50 active:scale-95"
                >
                  {isSubmitting ? 'Processing...' : 'Complete Registration'}
                </button>
              </div>
              <p className="text-center text-[10px] text-gray-400 font-medium">
                By registering, you agree to CUK's terms and conditions.
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

function FeatureItem({ title, desc }: { title: string, desc: string }) {
  return (
    <div className="flex gap-4">
      <div className="w-1.5 h-1.5 bg-cuk-gold rounded-full mt-1.5 flex-shrink-0"></div>
      <div>
        <h4 className="text-[11px] font-black text-cuk-charcoal uppercase tracking-tight mb-1">{title}</h4>
        <p className="text-[11px] text-gray-500 font-medium leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}
