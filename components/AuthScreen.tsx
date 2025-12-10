import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from './Button';
import { Typewriter } from './Typewriter';
import { User } from '../types';

interface AuthScreenProps {
  onComplete: (user: User) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onComplete }) => {
  const [step, setStep] = useState(1); // 1: Welcome, 2: Student?, 3: Age, 4: Email
  const [data, setData] = useState<Partial<User>>({});

  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6 } },
    exit: { opacity: 0, x: -20 }
  };

  const handleStudentSelect = (isStudent: boolean) => {
    setData({ ...data, isStudent });
    setStep(3);
  };

  const handleAgeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    const age = formData.get('age') as string;
    if (age) {
      setData({ ...data, age });
      setStep(4);
    }
  };

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    const email = formData.get('email') as string;
    if (email) {
      const finalUser: User = { 
        ...data, 
        email, 
        id: email,
        language: 'English', // Default language
        isStudent: data.isStudent || false,
        age: data.age || '18'
      };
      onComplete(finalUser);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-dark-900 p-4 transition-colors duration-300">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
           <motion.div 
             initial={{ scale: 0.8, opacity: 0 }}
             animate={{ scale: 1, opacity: 1 }}
             className="w-20 h-20 bg-gradient-to-tr from-primary-500 to-indigo-600 rounded-2xl mx-auto mb-4 flex items-center justify-center shadow-lg shadow-primary-500/30"
           >
             <span className="text-4xl">📅</span>
           </motion.div>
           <h1 className="text-3xl font-display font-bold text-gray-900 dark:text-white">
             <Typewriter text="Planify" speed={80} />
           </h1>
        </div>

        {step === 1 && (
           <motion.div
             variants={containerVariants}
             initial="hidden"
             animate="visible"
             exit="exit"
             className="space-y-4"
           >
             <p className="text-center text-gray-600 dark:text-gray-300 mb-8">
               Your personal AI planning assistant. <br/> Let's get your life organized.
             </p>
             <Button className="w-full" onClick={() => setStep(2)}>Get Started</Button>
             
             <div className="relative my-6">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-200 dark:border-gray-700"></div></div>
                <div className="relative flex justify-center text-sm"><span className="px-2 bg-gray-50 dark:bg-dark-900 text-gray-500 dark:text-gray-400">Or continue with</span></div>
             </div>

             <div className="grid grid-cols-2 gap-4">
               <Button variant="secondary" onClick={() => {}}>Google</Button>
               <Button variant="secondary" onClick={() => {}}>Apple</Button>
             </div>

             <div className="pt-8 text-center">
                <p className="text-xs font-medium text-gray-400 dark:text-gray-500">
                  Made by Syeda Wardah Abbas
                </p>
             </div>
           </motion.div>
        )}

        {step === 2 && (
          <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
             <h2 className="text-xl font-medium text-center text-gray-900 dark:text-white">Are you a student?</h2>
             <div className="space-y-3">
               <Button className="w-full animate-float" onClick={() => handleStudentSelect(true)}>Yes, I am a Student 🎓</Button>
               <Button variant="secondary" className="w-full" onClick={() => handleStudentSelect(false)}>No, I'm working/other 💼</Button>
             </div>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div variants={containerVariants} initial="hidden" animate="visible">
            <h2 className="text-xl font-medium text-center mb-6 text-gray-900 dark:text-white">How old are you?</h2>
            <form onSubmit={handleAgeSubmit} className="space-y-4">
              <input 
                name="age" 
                type="number" 
                placeholder="Enter your age" 
                className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-dark-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none placeholder-gray-400 dark:placeholder-gray-500"
                required
                min="10"
                max="100"
              />
              <Button type="submit" className="w-full">Next</Button>
            </form>
          </motion.div>
        )}

        {step === 4 && (
          <motion.div variants={containerVariants} initial="hidden" animate="visible">
            <h2 className="text-xl font-medium text-center mb-2 text-gray-900 dark:text-white">One last thing</h2>
            <p className="text-center text-sm text-gray-500 dark:text-gray-400 mb-6">We use your email to save your planners.</p>
            <form onSubmit={handleEmailSubmit} className="space-y-4">
              <input 
                name="email" 
                type="email" 
                placeholder="name@example.com" 
                className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-dark-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none placeholder-gray-400 dark:placeholder-gray-500"
                required
              />
              <input 
                name="password" 
                type="password" 
                placeholder="Create a password" 
                className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-dark-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none placeholder-gray-400 dark:placeholder-gray-500"
                required
              />
              <Button type="submit" className="w-full">
                Create Account / Login
              </Button>
            </form>
          </motion.div>
        )}
      </div>
    </div>
  );
};