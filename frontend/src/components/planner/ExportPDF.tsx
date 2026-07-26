'use client';

import { FileDown, Loader2 } from 'lucide-react';
import { useState } from 'react';

interface ExportPDFProps {
  elementId?: string; // ID of the element to print
  title?: string;
  className?: string;
  variant?: 'outline' | 'primary';
}

export function ExportPDF({ elementId = 'itinerary-content', title = 'Travel Itinerary', className = '', variant = 'outline' }: ExportPDFProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handlePrint = () => {
    setIsExporting(true);
    
    // Using a timeout just to show the loading state briefly
    setTimeout(() => {
      // In a real sophisticated app you might use html2canvas + jspdf here
      // But browser print is often better and more accessible for basic document generation
      // Just need to ensure print media queries are set up in CSS
      window.print();
      setIsExporting(false);
    }, 500);
  };

  const baseStyles = "flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all disabled:opacity-50";
  const variants = {
    outline: "border border-surface-200 dark:border-surface-700 hover:bg-surface-100 dark:hover:bg-surface-800",
    primary: "gradient-primary text-white shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40"
  };

  return (
    <>
      <button
        onClick={handlePrint}
        disabled={isExporting}
        className={`${baseStyles} ${variants[variant]} ${className}`}
      >
        {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4" />}
        Export PDF
      </button>

      {/* Add global print styles to hide UI elements during printing */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #${elementId}, #${elementId} * {
            visibility: visible;
          }
          #${elementId} {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          /* Hide things we don't want printed within the content */
          .no-print {
            display: none !important;
          }
          .glass-card {
            background: white !important;
            border: 1px solid #ccc !important;
            box-shadow: none !important;
            break-inside: avoid;
          }
          .dark .glass-card {
            background: white !important;
            color: black !important;
          }
          /* Force text color for printing */
          * {
            color: black !important;
          }
        }
      `}</style>
    </>
  );
}
