import React from 'react';

export default function LibraryPage() {
  return (
    <div className="pt-16 pb-10 px-4 sm:px-8 max-w-7xl mx-auto">
      <div className="mb-10">
        <span className="text-cuk-green font-black text-[9px] uppercase tracking-[0.3em]">Library</span>
        <h1 className="text-2xl sm:text-3xl font-black text-cuk-green mt-1 uppercase tracking-tight">Knowledge Hub</h1>
        <div className="w-16 h-1 bg-cuk-gold mt-3 rounded-full"></div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        <div className="space-y-6">
          <h2 className="text-sm font-black text-cuk-green uppercase tracking-widest">CUK Library Services</h2>
          <p className="text-xs text-gray-600 font-medium leading-relaxed">
            The CUK Library is a hub of information and knowledge, providing a wide range 
            of resources and services to support teaching, learning, and research.
          </p>
          <div className="space-y-4">
            <h3 className="text-[11px] font-black uppercase tracking-widest text-cuk-charcoal">Our Resources</h3>
            <ul className="space-y-2 text-xs text-gray-600 font-medium">
              <li className="flex items-center gap-2"><div className="w-1.5 h-1.5 bg-cuk-gold rounded-full"></div> Extensive collection of books and journals</li>
              <li className="flex items-center gap-2"><div className="w-1.5 h-1.5 bg-cuk-gold rounded-full"></div> E-books and online databases</li>
              <li className="flex items-center gap-2"><div className="w-1.5 h-1.5 bg-cuk-gold rounded-full"></div> Reference and information services</li>
              <li className="flex items-center gap-2"><div className="w-1.5 h-1.5 bg-cuk-gold rounded-full"></div> Quiet study areas and computer labs</li>
            </ul>
          </div>
        </div>
        <div className="bg-cuk-green/5 p-8 rounded-3xl border border-cuk-green/10">
          <h3 className="text-sm font-black text-cuk-green mb-4 uppercase tracking-widest">Library Hours</h3>
          <div className="space-y-3 text-xs font-medium">
            <p className="flex justify-between border-b border-cuk-green/10 pb-2">
              <span className="text-gray-500">Monday - Friday</span>
              <span className="text-cuk-charcoal font-bold">8:00 AM - 10:00 PM</span>
            </p>
            <p className="flex justify-between border-b border-cuk-green/10 pb-2">
              <span className="text-gray-500">Saturday</span>
              <span className="text-cuk-charcoal font-bold">8:00 AM - 5:00 PM</span>
            </p>
            <p className="flex justify-between">
              <span className="text-gray-500">Sunday</span>
              <span className="text-red-500 font-bold uppercase tracking-widest text-[10px]">Closed</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
