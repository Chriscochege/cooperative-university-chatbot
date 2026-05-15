import { BrowserRouter as Router, Routes, Route, Link, useLocation, Outlet } from 'react-router-dom';
import React, { useState, ReactNode, useEffect } from 'react';
import { motion } from 'motion/react';
import ChatWidget from './components/ChatWidget';
import AdminDashboard from './components/AdminDashboard';
import AboutPage from './pages/AboutPage';
import AcademicsPage from './pages/AcademicsPage';
import AdmissionsPage from './pages/AdmissionsPage';
import StudentPortal from './pages/StudentPortal';
import PaymentCallbackPage from './pages/PaymentCallbackPage';
import ResearchPage from './pages/ResearchPage';
import LibraryPage from './pages/LibraryPage';
import { Phone, Mail, MapPin, Facebook, Twitter, Instagram, Linkedin, Search, Menu, X, ChevronRight, Bot, LogIn, GraduationCap } from 'lucide-react';

const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
  e.currentTarget.src = "/Images/logo.webp";
};

function Layout() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="flex flex-col min-h-screen text-xs sm:text-sm">
      {/* Top Bar - Hidden on small mobile */}
      <div className="hidden sm:flex bg-cuk-green text-cuk-white py-1 px-4 sm:px-8 justify-between items-center text-[9px] sm:text-[11px] font-medium border-b border-white/10">
        <div className="flex gap-4">
          <span className="flex items-center gap-1"><Phone size={9} /> +254 724 311 606</span>
          <span className="flex items-center gap-1"><Mail size={9} /> enquiries@cuk.ac.ke</span>
        </div>
        <div className="flex gap-4">
          <Link to="/student-portal" className="hover:text-cuk-gold transition-colors">Student Portal</Link>
          <a href="https://emasomo.cuk.ac.ke" className="hover:text-cuk-gold transition-colors">E-Learning</a>
        </div>
      </div>

      {/* Navigation */}
      <nav className="bg-cuk-white/90 backdrop-blur-md shadow-sm sticky top-0 z-40 border-b border-black/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-2 flex justify-between items-center">
          <Link to="/" className="flex items-center gap-2 sm:gap-3">
            <img 
              src="https://cuk.ac.ke/wp-content/uploads/2020/01/CUK-Logo-1.png" 
              alt="CUK Logo" 
              className="h-8 sm:h-12"
              referrerPolicy="no-referrer"
              onError={handleImageError}
            />
            <div className="hidden xs:block">
              <h1 className="text-cuk-green font-black text-xs sm:text-base leading-none uppercase tracking-tight">The Co-operative University</h1>
              <p className="text-cuk-gold text-[7px] sm:text-[9px] font-bold tracking-[0.2em] uppercase">of Kenya</p>
            </div>
          </Link>
          
          {/* Desktop Nav */}
          <div className="hidden lg:flex items-center gap-5 text-[10px] font-bold text-cuk-charcoal uppercase tracking-wider">
            <Link to="/" className="hover:text-cuk-green transition-colors pb-1">Home</Link>
            <Link to="/about" className="hover:text-cuk-green transition-colors pb-1">About</Link>
            <Link to="/academics" className="hover:text-cuk-green transition-colors pb-1">Academics</Link>
            <Link to="/admissions" className="hover:text-cuk-green transition-colors pb-1">Admissions</Link>
            <Link to="/research" className="hover:text-cuk-green transition-colors pb-1">Research</Link>
            <Link to="/library" className="hover:text-cuk-green transition-colors pb-1">Library</Link>
            <Link to="/student-portal" className="flex items-center gap-1.5 bg-cuk-gold/20 text-cuk-green px-2.5 py-1 rounded-full hover:bg-cuk-gold transition-all">
              <GraduationCap size={12} />
              Student Portal
            </Link>
            <Link to="/admin" className="flex items-center gap-1.5 bg-cuk-gray px-2.5 py-1 rounded-full hover:bg-cuk-green hover:text-cuk-white transition-all">
              <LogIn size={12} />
              Staff Login
            </Link>
          </div>

          {/* Mobile Menu Toggle */}
          <div className="flex items-center gap-3 lg:hidden">
            <Link to="/admin" className="text-cuk-green p-1.5">
              <LogIn size={18} />
            </Link>
            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="text-cuk-green p-1">
              {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Overlay */}
        {isMenuOpen && (
          <div className="lg:hidden absolute top-full left-0 w-full bg-cuk-white border-b border-black/5 shadow-xl py-4 px-4 flex flex-col gap-3 text-xs font-bold uppercase tracking-widest animate-in slide-in-from-top duration-300">
            <Link to="/" onClick={() => setIsMenuOpen(false)} className="text-cuk-green">Home</Link>
            <Link to="/about" onClick={() => setIsMenuOpen(false)}>About Us</Link>
            <Link to="/academics" onClick={() => setIsMenuOpen(false)}>Academics</Link>
            <Link to="/admissions" onClick={() => setIsMenuOpen(false)}>Admissions</Link>
            <Link to="/research" onClick={() => setIsMenuOpen(false)}>Research</Link>
            <Link to="/library" onClick={() => setIsMenuOpen(false)}>Library</Link>
            <div className="pt-3 border-t border-black/5">
              <Link to="/admin" onClick={() => setIsMenuOpen(false)} className="flex items-center gap-2 text-cuk-green">
                <LogIn size={16} />
                Staff Portal
              </Link>
            </div>
          </div>
        )}
      </nav>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer - Minimalist */}
      <footer className="bg-cuk-charcoal text-cuk-white py-10 px-4 sm:px-8 mt-auto">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <img 
              src="https://cuk.ac.ke/wp-content/uploads/2020/01/CUK-Logo-1.png" 
              alt="CUK Logo" 
              className="h-10 brightness-200"
              referrerPolicy="no-referrer"
              onError={handleImageError}
            />
            <p className="text-[11px] text-gray-400 leading-relaxed max-w-xs font-medium">
              Quality Co-operative Training for community empowerment and national development.
            </p>
          </div>
          
          <div>
            <h4 className="text-[11px] font-black uppercase tracking-widest mb-3 text-cuk-gold">Quick Links</h4>
            <ul className="space-y-1.5 text-[10px] text-gray-400 font-bold uppercase tracking-wider">
              <li><Link to="/admissions" className="hover:text-cuk-gold transition-colors">Admissions</Link></li>
              <li><a href="https://studentportal.cuk.ac.ke" className="hover:text-cuk-gold transition-colors">Portals</a></li>
              <li><a href="https://emasomo.cuk.ac.ke" className="hover:text-cuk-gold transition-colors">E-Learning</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-[11px] font-black uppercase tracking-widest mb-3 text-cuk-gold">Contact</h4>
            <ul className="space-y-1.5 text-[10px] text-gray-400 font-medium">
              <li>Karen, Nairobi, Kenya</li>
              <li>+254 724 311 606</li>
              <li>enquiries@cuk.ac.ke</li>
            </ul>
          </div>

          <div>
            <h4 className="text-[11px] font-black uppercase tracking-widest mb-3 text-cuk-gold">Social</h4>
            <div className="flex gap-2.5">
              <SocialIcon icon={<Facebook size={12} />} />
              <SocialIcon icon={<Twitter size={12} />} />
              <SocialIcon icon={<Instagram size={12} />} />
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto mt-10 pt-5 border-t border-white/5 text-center text-[9px] text-gray-500 font-bold uppercase tracking-widest">
          <p>&copy; {new Date().getFullYear()} The Co-operative University of Kenya</p>
        </div>
      </footer>

      {/* Floating Chat Widget */}
      <ChatWidget />
    </div>
  );
}

function AppLoadingScreen() {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-cuk-green text-cuk-white">
      <div className="w-full max-w-sm px-8 text-center">
        <div className="mx-auto mb-6 h-16 w-16 rounded-2xl bg-cuk-gold flex items-center justify-center shadow-2xl">
          <GraduationCap className="h-9 w-9 text-cuk-green" />
        </div>
        <h1 className="text-2xl font-black uppercase tracking-tight">LEO AI</h1>
        <p className="mt-2 text-[10px] font-black uppercase tracking-[0.3em] text-cuk-gold">The Co-operative University of Kenya</p>
        <div className="mt-8 h-2 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-1/2 animate-[cuk-loading_1.2s_ease-in-out_infinite] rounded-full bg-cuk-gold" />
        </div>
        <p className="mt-4 text-[10px] font-bold uppercase tracking-widest text-white/60">Preparing portal services</p>
      </div>
    </div>
  );
}

function HomePage() {
  return (
    <>
      {/* Falling Images Background Effect */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden opacity-30">
        <FallingImages />
      </div>

      {/* Hero Section */}
      <section className="relative h-[400px] sm:h-[550px] flex items-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img 
            src="https://cuk.ac.ke/wp-content/uploads/2022/03/Graduation-1.jpg" 
            alt="CUK Graduation" 
            className="w-full h-full object-cover brightness-[0.3]"
            referrerPolicy="no-referrer"
            onError={handleImageError}
          />
          <div className="absolute inset-0 bg-gradient-to-br from-cuk-green/80 to-[#004d00]/80"></div>
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 w-full">
          <div className="max-w-2xl text-cuk-white space-y-3 sm:space-y-5">
            <div className="inline-block bg-cuk-gold/20 backdrop-blur-sm text-cuk-gold border border-cuk-gold/30 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest">
              Chartered Public University
            </div>
            <h2 className="text-2xl sm:text-5xl font-black leading-tight tracking-tighter">
              Empowering <span className="text-cuk-gold">Communities</span> Through Innovation
            </h2>
            <p className="text-xs sm:text-base text-white/80 leading-relaxed max-w-lg font-medium">
              Join a world-class institution dedicated to excellence in co-operative training, 
              research, and consultancy.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Link to="/admissions" className="bg-cuk-gold text-cuk-green px-5 py-2.5 rounded-lg font-black text-[11px] sm:text-xs uppercase tracking-widest hover:bg-cuk-white transition-all shadow-xl">
                Apply Now
              </Link>
              <Link to="/academics" className="bg-white/5 backdrop-blur-md border border-white/20 text-cuk-white px-5 py-2.5 rounded-lg font-bold text-[11px] sm:text-xs uppercase tracking-widest hover:bg-cuk-white hover:text-cuk-green transition-all">
                Programs
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Minimalist Stats */}
      <section className="bg-cuk-white py-10 px-4 sm:px-8 border-b border-black/5">
        <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-6">
          <StatItem value="2016" label="Chartered" />
          <StatItem value="10k+" label="Students" />
          <StatItem value="50+" label="Programs" />
          <StatItem value="100%" label="Excellence" />
        </div>
      </section>

      {/* Schools Section - Minimalist */}
      <section className="bg-cuk-gray/50 py-16 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <span className="text-cuk-green font-black text-[9px] uppercase tracking-[0.4em] block mb-1">Academic Excellence</span>
            <h2 className="text-2xl sm:text-3xl font-black text-cuk-green">Our Schools</h2>
            <div className="w-16 h-1 bg-cuk-gold mx-auto mt-3 rounded-full"></div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <SchoolCard 
              title="SBE" 
              name="Business & Economics" 
              desc="Leading in business education and economic research with a focus on co-operative models."
              link="/academics"
            />
            <SchoolCard 
              title="SCM" 
              name="Computing & Mathematics" 
              desc="Innovating through technology, data science, and mathematical excellence for the digital age."
              link="/academics"
            />
            <SchoolCard 
              title="SCCD" 
              name="Co-operatives Development" 
              desc="The premier center for co-operative training and community development in East Africa."
              link="/academics"
            />
          </div>
        </div>
      </section>

      {/* Why Choose CUK */}
      <section className="bg-cuk-white py-16 px-4 sm:px-8 overflow-hidden">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-10">
          <div className="flex-1 space-y-5">
            <span className="text-cuk-gold font-black text-[9px] uppercase tracking-[0.3em]">Why Choose Us</span>
            <h2 className="text-2xl sm:text-3xl font-black text-cuk-green leading-tight">
              A Legacy of <span className="text-cuk-gold">Excellence</span> in Co-operative Education
            </h2>
            <p className="text-xs text-gray-600 leading-relaxed font-medium">
              The Co-operative University of Kenya is a leading center for quality training, research, and consultancy. 
              We provide a unique learning environment that combines academic rigor with practical industry insights.
            </p>
            <ul className="space-y-3">
              {[
                "Industry-aligned curriculum",
                "State-of-the-art research facilities",
                "Strong co-operative movement links",
                "Vibrant student life and sports"
              ].map((item, i) => (
                <li key={i} className="flex items-center gap-2.5 text-[11px] font-bold text-cuk-charcoal">
                  <div className="w-4 h-4 rounded-full bg-cuk-green/10 flex items-center justify-center text-cuk-green">
                    <ChevronRight size={12} />
                  </div>
                  {item}
                </li>
              ))}
            </ul>
            <Link to="/about" className="inline-block bg-cuk-green text-cuk-white px-6 py-2.5 rounded-lg font-black text-[10px] uppercase tracking-widest hover:bg-cuk-charcoal transition-all shadow-lg">
              Learn More About Us
            </Link>
          </div>
          <div className="flex-1 relative">
            <div className="absolute -top-8 -right-8 w-48 h-48 bg-cuk-gold/10 rounded-full blur-3xl"></div>
            <div className="absolute -bottom-8 -left-8 w-48 h-48 bg-cuk-green/10 rounded-full blur-3xl"></div>
            <div className="relative z-10 w-full h-[300px] bg-gradient-to-tr from-cuk-charcoal to-cuk-green rounded-xl shadow-2xl border border-black/5 flex items-center justify-center overflow-hidden">
              <div className="absolute inset-0 opacity-10">
                <div className="grid grid-cols-8 h-full w-full">
                  {Array.from({ length: 32 }).map((_, i) => (
                    <div key={i} className="border border-white/10"></div>
                  ))}
                </div>
              </div>
              <div className="text-center space-y-2">
                <div className="text-cuk-gold font-black text-4xl">CUK</div>
                <div className="text-white/40 text-[8px] font-black uppercase tracking-[0.4em]">Excellence • Innovation</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function StatItem({ value, label }: { value: string, label: string }) {
  return (
    <div className="text-center">
      <div className="text-xl sm:text-2xl font-black text-cuk-green">{value}</div>
      <div className="text-[9px] font-black text-gray-400 uppercase tracking-widest mt-1">{label}</div>
    </div>
  );
}

function SchoolCard({ title, name, desc, link }: { title: string, name: string, desc: string, link: string }) {
  return (
    <div className="bg-cuk-white p-6 rounded-2xl border border-black/5 hover:border-cuk-green/20 hover:shadow-2xl transition-all group relative overflow-hidden">
      <div className="absolute top-0 right-0 w-20 h-20 bg-cuk-gold/5 rounded-bl-full -mr-10 -mt-10 group-hover:scale-150 transition-transform duration-500"></div>
      <div className="text-cuk-gold font-black text-lg mb-1.5">{title}</div>
      <h4 className="text-base font-black text-cuk-green mb-2.5">{name}</h4>
      <p className="text-[11px] text-gray-500 leading-relaxed mb-5 font-medium">{desc}</p>
      <Link to={link} className="text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5 text-cuk-green hover:gap-2 transition-all">
        Explore Now <ChevronRight size={10} />
      </Link>
    </div>
  );
}

function SocialIcon({ icon }: { icon: ReactNode }) {
  return (
    <a href="#" className="w-7 h-7 bg-white/5 rounded-lg flex items-center justify-center hover:bg-cuk-gold hover:text-cuk-green transition-all">
      {icon}
    </a>
  );
}

function FallingImages() {
  const images = [
    "https://cuk.ac.ke/wp-content/uploads/2020/01/CUK-Logo-1.png",
    "https://cuk.ac.ke/wp-content/uploads/2022/03/Graduation-1.jpg",
    "https://cuk.ac.ke/wp-content/uploads/2022/03/Campus-Life.jpg",
    "https://cuk.ac.ke/wp-content/uploads/2022/03/Research.jpg"
  ];

  return (
    <>
      {Array.from({ length: 12 }).map((_, i) => (
          <motion.img
            key={i}
            src={images[i % images.length]}
            referrerPolicy="no-referrer"
            initial={{ 
              y: -100, 
              x: Math.random() * 100 + "%", 
              rotate: Math.random() * 360,
              opacity: 0 
            }}
            animate={{ 
              y: "110vh", 
              rotate: Math.random() * 720,
              opacity: [0, 1, 1, 0]
            }}
            transition={{ 
              duration: 10 + Math.random() * 20, 
              repeat: Infinity, 
              delay: Math.random() * 20,
              ease: "linear"
            }}
            className="absolute w-12 sm:w-20 h-auto grayscale opacity-50"
            onError={handleImageError}
          />
      ))}
    </>
  );
}

export default function App() {
  const [isAppLoading, setIsAppLoading] = useState(true);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setIsAppLoading(false), 900);
    return () => window.clearTimeout(timeoutId);
  }, []);

  if (isAppLoading) return <AppLoadingScreen />;

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="academics" element={<AcademicsPage />} />
          <Route path="admissions" element={<AdmissionsPage />} />
          <Route path="research" element={<ResearchPage />} />
          <Route path="library" element={<LibraryPage />} />
          <Route path="student-portal" element={<StudentPortal />} />
          <Route path="payment/callback" element={<PaymentCallbackPage />} />
        </Route>
        <Route path="/admin" element={<AdminDashboard />} />
      </Routes>
    </Router>
  );
}
