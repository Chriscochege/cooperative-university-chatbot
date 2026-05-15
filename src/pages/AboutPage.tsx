import React from 'react';

export default function AboutPage() {
  return (
    <div className="pt-16 pb-10 px-4 sm:px-8 max-w-7xl mx-auto">
      <div className="mb-8">
        <span className="text-cuk-green font-black text-[9px] uppercase tracking-[0.3em]">About Us</span>
        <h1 className="text-2xl sm:text-3xl font-black text-cuk-green mt-1 uppercase tracking-tight">Our Identity</h1>
        <div className="w-16 h-1 bg-cuk-gold mt-3 rounded-full"></div>
      </div>
      
      <div className="max-w-4xl text-gray-600 space-y-6 text-xs sm:text-sm font-medium leading-relaxed">
        <p>
          The Co-operative University of Kenya (CUK) is a leading public university in Kenya, 
          chartered in 2016. We are dedicated to providing quality education and training 
          in co-operative management, business, computing, and community development.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
          <div className="bg-cuk-gray/50 p-6 rounded-2xl border border-black/5">
            <h2 className="text-sm font-black text-cuk-green uppercase tracking-widest mb-3">Our Vision</h2>
            <p>To be a leading Global University in Training, Research and Innovation for Co-operative Development.</p>
          </div>
          <div className="bg-cuk-gray/50 p-6 rounded-2xl border border-black/5">
            <h2 className="text-sm font-black text-cuk-green uppercase tracking-widest mb-3">Our Mission</h2>
            <p>To provide education, training, research and innovation in co-operative development and other areas of study for community empowerment and national development.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
