import React, { useRef, useState, useEffect } from 'react';
import { PlannerData } from '../types';
import { motion } from 'framer-motion';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { Button } from './Button';

interface PlannerCardProps {
  data: PlannerData;
}

export const PlannerCard: React.FC<PlannerCardProps> = ({ data }) => {
  const printRef = useRef<HTMLDivElement>(null);
  const [schedule, setSchedule] = useState(data.schedule);

  // Sync state if data prop changes
  useEffect(() => {
    setSchedule(data.schedule);
  }, [data]);

  const toggleTask = (index: number) => {
    setSchedule(prev => prev.map((item, i) => 
      i === index ? { ...item, done: !item.done } : item
    ));
  };

  const handleDownloadPNG = async () => {
    if (printRef.current) {
      try {
        const canvas = await html2canvas(printRef.current, { scale: 2 });
        const image = canvas.toDataURL("image/png");
        const link = document.createElement("a");
        link.href = image;
        link.download = `${data.title.replace(/\s+/g, '_')}.png`;
        link.click();
      } catch (error) {
        console.error("Failed to generate PNG:", error);
        alert("Failed to download PNG. Please try again.");
      }
    }
  };

  const handleDownloadPDF = async () => {
    if (printRef.current) {
      try {
        const canvas = await html2canvas(printRef.current, { scale: 2 });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({
          orientation: 'portrait',
          unit: 'px',
          format: [canvas.width, canvas.height]
        });
        pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
        pdf.save(`${data.title.replace(/\s+/g, '_')}.pdf`);
      } catch (error) {
        console.error("Failed to generate PDF:", error);
        alert("Failed to download PDF. Please try again.");
      }
    }
  };

  return (
    <div className="flex flex-col gap-4 mt-4 w-full max-w-md mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-xl shadow-2xl bg-white dark:bg-dark-800 text-gray-900 dark:text-gray-100"
      >
        <div ref={printRef} className="p-8 bg-white dark:bg-dark-900 min-h-[500px] border-4 border-primary-500/20">
          <div className="text-center mb-6">
            <h2 className="text-3xl font-display font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary-500 to-indigo-600 mb-2">
              {data.title}
            </h2>
            <p className="text-sm uppercase tracking-widest text-gray-500 dark:text-gray-400">{data.type} Plan</p>
          </div>
          
          <div className="space-y-4">
            {schedule.map((item, index) => (
              <div 
                key={index} 
                className={`flex items-center p-3 rounded-lg border transition-all duration-300 ${item.done ? 'bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-900/30' : 'bg-gray-50 dark:bg-dark-800 border-gray-100 dark:border-gray-700'}`}
                onClick={() => toggleTask(index)}
              >
                <div className="mr-3">
                   <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${item.done ? 'bg-green-500 border-green-500' : 'border-gray-300 dark:border-gray-600'}`}>
                     {item.done && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                   </div>
                </div>
                <div className={`w-20 font-mono text-sm font-bold ${item.done ? 'text-green-600 dark:text-green-400 decoration-slice' : 'text-primary-600 dark:text-primary-400'}`}>
                    {item.time}
                </div>
                <div className="flex-1 cursor-pointer">
                  <div className={`font-medium transition-all ${item.done ? 'line-through text-gray-400 dark:text-gray-400' : 'text-gray-900 dark:text-gray-100'}`}>{item.activity}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 capitalize">{item.category}</div>
                </div>
              </div>
            ))}
          </div>
          
          <div className="mt-8 pt-4 border-t border-gray-100 dark:border-gray-800 text-center text-xs text-gray-400">
            Created with Planify
          </div>
        </div>
      </motion.div>

      <div className="flex gap-2 justify-center">
        <Button variant="secondary" onClick={handleDownloadPNG}>Download PNG</Button>
        <Button variant="secondary" onClick={handleDownloadPDF}>Download PDF</Button>
      </div>
    </div>
  );
};