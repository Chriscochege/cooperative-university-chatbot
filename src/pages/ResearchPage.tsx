import React from 'react';

export default function ResearchPage() {
  return (
    <div className="pt-16 pb-10 px-4 sm:px-8 max-w-7xl mx-auto">
      <div className="mb-10">
        <span className="text-cuk-green font-black text-[9px] uppercase tracking-[0.3em]">Research</span>
        <h1 className="text-2xl sm:text-3xl font-black text-cuk-green mt-1 uppercase tracking-tight">Innovation</h1>
        <div className="w-16 h-1 bg-cuk-gold mt-3 rounded-full"></div>
      </div>

      <div className="max-w-4xl text-gray-600 space-y-6 text-xs sm:text-sm font-medium leading-relaxed">
        <p>
          The Co-operative University of Kenya (CUK) is committed to excellence in research 
          and innovation. Our research activities are focused on addressing real-world 
          challenges and contributing to the global body of knowledge.
        </p>
        <div className="bg-cuk-gray/50 p-8 rounded-3xl border border-black/5">
          <h2 className="text-sm font-black text-cuk-green uppercase tracking-widest mb-4">Research Priority Areas</h2>
          <ul className="space-y-3">
            {[
              "Co-operative Development and Management",
              "Entrepreneurship and Small Business Management",
              "Community Development and Social Transformation",
              "Information and Communication Technology for Development",
              "Environmental Sustainability and Climate Change"
            ].map((item, i) => (
              <li key={i} className="flex items-center gap-3">
                <div className="w-1.5 h-1.5 bg-cuk-gold rounded-full"></div>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
