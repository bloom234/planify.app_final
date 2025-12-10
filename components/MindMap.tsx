import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { MindMapNode } from '../types';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { Button } from './Button';

interface MindMapProps {
  root: MindMapNode;
  topic: string;
}

const NodeView: React.FC<{ node: MindMapNode; level: number }> = ({ node, level }) => {
  const colors = [
    'bg-primary-500 border-primary-600 text-white shadow-lg shadow-primary-500/30',
    'bg-white dark:bg-dark-800 border-indigo-400 text-gray-900 dark:text-gray-100',
    'bg-white dark:bg-dark-800 border-teal-400 text-gray-900 dark:text-gray-100',
    'bg-white dark:bg-dark-800 border-pink-400 text-gray-900 dark:text-gray-100'
  ];

  const styleClass = level === 0 ? colors[0] : colors[Math.min(level, colors.length - 1)];
  const sizeClass = level === 0 ? 'text-lg px-6 py-3 font-bold' : 'text-sm px-4 py-2 font-medium';

  return (
    <div className="flex flex-col items-center">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: level * 0.1 }}
        className={`rounded-full border-2 ${styleClass} ${sizeClass} z-10 relative text-center min-w-[100px] max-w-[200px] transition-colors duration-300`}
      >
        {node.label}
      </motion.div>
      
      {node.children && node.children.length > 0 && (
        <div className="flex gap-8 mt-8 relative">
           {/* Vertical Line from Parent */}
           <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-8 w-0.5 h-8 bg-gray-300 dark:bg-gray-600 -z-0"></div>
           
           {/* Horizontal Connector Bar */}
           {node.children.length > 1 && (
             <div className="absolute top-0 left-0 right-0 h-0.5 bg-gray-300 dark:bg-gray-600 -z-0" 
                  style={{ 
                    left: `calc(100% / ${node.children.length * 2})`, 
                    right: `calc(100% / ${node.children.length * 2})` 
                  }}>
             </div>
           )}

          {node.children.map((child, index) => (
            <div key={child.id || index} className="relative flex flex-col items-center">
              {/* Vertical Line to Child */}
              {node.children!.length > 1 && <div className="absolute -top-8 w-0.5 h-8 bg-gray-300 dark:bg-gray-600"></div>}
              {node.children!.length === 1 && <div className="absolute -top-8 w-0.5 h-8 bg-gray-300 dark:bg-gray-600"></div>}
              
              <NodeView node={child} level={level + 1} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const MindMap: React.FC<MindMapProps> = ({ root, topic }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const captureRef = useRef<HTMLDivElement>(null);

  const handleDownloadPNG = async () => {
    if (captureRef.current) {
      // Temporarily scale up for better resolution or handle transform
      const canvas = await html2canvas(captureRef.current, { 
        backgroundColor: null,
        scale: 2
      });
      const image = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = image;
      link.download = `${topic.replace(/\s+/g, '_')}_MindMap.png`;
      link.click();
    }
  };

  const handleDownloadPDF = async () => {
    if (captureRef.current) {
      const canvas = await html2canvas(captureRef.current, { 
        backgroundColor: '#ffffff', // Force white background for PDF
        scale: 2
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'px',
        format: [canvas.width, canvas.height]
      });
      pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
      pdf.save(`${topic.replace(/\s+/g, '_')}_MindMap.pdf`);
    }
  };

  return (
    <div className="flex flex-col gap-4 w-full">
        <div 
          ref={containerRef} 
          className="w-full h-[60vh] bg-gray-50 dark:bg-dark-900 rounded-2xl border border-gray-100 dark:border-dark-700 overflow-hidden relative touch-none shadow-inner cursor-grab active:cursor-grabbing group transition-colors duration-300"
        >
           {/* Header Overlay */}
           <div className="absolute top-4 left-4 z-20 bg-white/80 dark:bg-black/50 backdrop-blur-sm px-4 py-2 rounded-full shadow-sm pointer-events-none">
             <h3 className="font-display font-bold text-gray-700 dark:text-gray-200 text-xs uppercase tracking-widest flex items-center gap-2">
                <span className="text-lg">🧠</span> {topic}
             </h3>
           </div>
           
           {/* Hint Overlay */}
           <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 text-[10px] text-gray-400 dark:text-gray-500 uppercase tracking-widest bg-white/50 dark:bg-black/20 px-3 py-1 rounded-full pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
             Drag to explore
           </div>
    
           <motion.div 
             ref={captureRef}
             drag
             // Large constraints to allow panning around freely
             dragConstraints={{ left: -1000, right: 1000, top: -1000, bottom: 1000 }}
             dragElastic={0.1}
             className="min-w-full min-h-full flex items-center justify-center p-20 origin-center"
           >
              <div className="scale-75 md:scale-90">
                <NodeView node={root} level={0} />
              </div>
           </motion.div>
        </div>

        <div className="flex justify-center gap-2">
          <Button variant="secondary" onClick={handleDownloadPNG} className="text-xs">
            Download PNG
          </Button>
          <Button variant="secondary" onClick={handleDownloadPDF} className="text-xs">
            Download PDF
          </Button>
        </div>
    </div>
  );
};
