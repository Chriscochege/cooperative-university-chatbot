import React, { useState, useMemo } from 'react';
import { Search, Filter, BookOpen, GraduationCap, Award, ChevronRight } from 'lucide-react';

const PROGRAMS = [
  { id: 1, title: "BSc. Software Engineering", school: "Computing & IT", level: "Degree", duration: "4 Years" },
  { id: 2, title: "BSc. Computer Science", school: "Computing & IT", level: "Degree", duration: "4 Years" },
  { id: 3, title: "Bachelor of Commerce", school: "Business & Economics", level: "Degree", duration: "4 Years" },
  { id: 4, title: "BSc. Co-operative Business", school: "Co-operatives & Community Development", level: "Degree", duration: "4 Years" },
  { id: 5, title: "Diploma in IT", school: "Computing & IT", level: "Diploma", duration: "2 Years" },
  { id: 6, title: "Diploma in Business Management", school: "Business & Economics", level: "Diploma", duration: "2 Years" },
  { id: 7, title: "Certificate in Co-operative Management", school: "Co-operatives & Community Development", level: "Certificate", duration: "1 Year" },
  { id: 8, title: "BSc. Community Development", school: "Co-operatives & Community Development", level: "Degree", duration: "4 Years" },
  { id: 9, title: "Diploma in Accounting", school: "Business & Economics", level: "Diploma", duration: "2 Years" },
  { id: 10, title: "Certificate in IT", school: "Computing & IT", level: "Certificate", duration: "1 Year" },
];

export default function AcademicsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSchool, setSelectedSchool] = useState('All');
  const [selectedLevel, setSelectedLevel] = useState('All');

  const schools = ["All", ...new Set(PROGRAMS.map(p => p.school))];
  const levels = ["All", ...new Set(PROGRAMS.map(p => p.level))];

  const filteredPrograms = useMemo(() => {
    return PROGRAMS.filter(p => {
      const matchesSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesSchool = selectedSchool === 'All' || p.school === selectedSchool;
      const matchesLevel = selectedLevel === 'All' || p.level === selectedLevel;
      return matchesSearch && matchesSchool && matchesLevel;
    });
  }, [searchQuery, selectedSchool, selectedLevel]);

  return (
    <div className="pt-24 pb-20 px-4 sm:px-8 max-w-7xl mx-auto space-y-16">
      {/* Schools Section */}
      <section>
        <div className="mb-10">
          <span className="text-cuk-green font-black text-[9px] uppercase tracking-[0.3em]">Academics</span>
          <h1 className="text-2xl sm:text-4xl font-black text-cuk-green mt-1 uppercase tracking-tight">Our Schools</h1>
          <div className="w-16 h-1.5 bg-cuk-gold mt-4 rounded-full"></div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[
            { title: "School of Co-operatives & Community Development", desc: "Leading training in co-operative management and social development.", icon: <Users className="text-cuk-green" size={24} /> },
            { title: "School of Business & Economics", desc: "Preparing future leaders in commerce, finance, and economics.", icon: <Award className="text-cuk-green" size={24} /> },
            { title: "School of Computing & Information Technology", desc: "Cutting-edge programs in software engineering, IT, and data science.", icon: <BookOpen className="text-cuk-green" size={24} /> },
            { title: "Institute of Technical & Vocational Education", desc: "Hands-on skills for the modern workforce.", icon: <GraduationCap className="text-cuk-green" size={24} /> },
            { title: "School of Graduate Studies", desc: "Advanced research and specialized professional training.", icon: <Award className="text-cuk-green" size={24} /> }
          ].map((school, i) => (
            <div key={i} className="bg-white p-8 rounded-3xl border border-black/5 hover:border-cuk-green/20 hover:shadow-2xl transition-all group relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-cuk-green/5 rounded-bl-full -mr-8 -mt-8 transition-all group-hover:scale-150"></div>
              <h3 className="text-sm font-black text-cuk-green mb-4 uppercase tracking-tight relative z-10">{school.title}</h3>
              <p className="text-[11px] text-gray-500 font-medium leading-relaxed relative z-10">{school.desc}</p>
              <div className="mt-6 flex items-center gap-2 text-cuk-green text-[10px] font-black uppercase tracking-widest group-hover:gap-3 transition-all">
                Learn More <ChevronRight size={14} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Find a Program Tool */}
      <section className="bg-cuk-green rounded-[40px] p-8 sm:p-12 text-cuk-white shadow-2xl shadow-cuk-green/20">
        <div className="max-w-3xl mb-10">
          <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight mb-4">Find Your Program</h2>
          <p className="text-xs sm:text-sm text-white/70 font-medium leading-relaxed">
            Discover the perfect course for your career goals. Filter through our diverse range of academic offerings.
          </p>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-cuk-green/50" size={18} />
            <input 
              type="text" 
              placeholder="Search by keyword..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white text-cuk-charcoal rounded-2xl pl-12 pr-4 py-4 text-xs font-bold outline-none focus:ring-4 focus:ring-cuk-gold/30 transition-all"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-cuk-green/50" size={18} />
            <select 
              value={selectedSchool}
              onChange={(e) => setSelectedSchool(e.target.value)}
              className="w-full bg-white text-cuk-charcoal rounded-2xl pl-12 pr-4 py-4 text-xs font-bold outline-none focus:ring-4 focus:ring-cuk-gold/30 appearance-none transition-all"
            >
              {schools.map(s => <option key={s} value={s}>{s === 'All' ? 'All Schools' : s}</option>)}
            </select>
          </div>
          <div className="relative">
            <GraduationCap className="absolute left-4 top-1/2 -translate-y-1/2 text-cuk-green/50" size={18} />
            <select 
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="w-full bg-white text-cuk-charcoal rounded-2xl pl-12 pr-4 py-4 text-xs font-bold outline-none focus:ring-4 focus:ring-cuk-gold/30 appearance-none transition-all"
            >
              {levels.map(l => <option key={l} value={l}>{l === 'All' ? 'All Levels' : l}</option>)}
            </select>
          </div>
        </div>

        {/* Results */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPrograms.length > 0 ? (
            filteredPrograms.map(program => (
              <div key={program.id} className="bg-white/10 backdrop-blur-md border border-white/10 p-6 rounded-2xl hover:bg-white/20 transition-all group">
                <div className="flex justify-between items-start mb-3">
                  <span className="bg-cuk-gold text-cuk-green text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full">
                    {program.level}
                  </span>
                  <span className="text-[9px] font-bold text-white/50 uppercase tracking-widest">
                    {program.duration}
                  </span>
                </div>
                <h4 className="text-xs font-black uppercase tracking-tight mb-2 group-hover:text-cuk-gold transition-colors">{program.title}</h4>
                <p className="text-[9px] text-white/60 font-bold uppercase tracking-widest">{program.school}</p>
              </div>
            ))
          ) : (
            <div className="col-span-full py-12 text-center">
              <p className="text-sm font-bold text-white/50 uppercase tracking-widest">No programs found matching your criteria.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

import { Users } from 'lucide-react';
