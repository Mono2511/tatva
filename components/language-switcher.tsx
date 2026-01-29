"use client";

import { Globe } from "lucide-react";
import { useTranslation, LANGUAGES, Language } from "@/lib/contexts/translation-context";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useRef, useEffect } from "react";

export function LanguageSwitcher() {
    const { language, setLanguage } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Close dropdown when clicking outside
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleLanguageChange = (lang: Language) => {
        setLanguage(lang);
        setIsOpen(false);
    };

    return (
        <div ref={dropdownRef} className="fixed top-6 right-6 z-[100]">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-xl border border-white/20 hover:border-green-500/50 transition-all text-white shadow-lg"
                aria-label="Change language"
            >
                <Globe className="w-5 h-5 text-green-400" />
                <span className="text-sm font-semibold">
                    {LANGUAGES[language].nativeName}
                </span>
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                        className="absolute right-0 mt-3 w-56 rounded-2xl bg-black/95 backdrop-blur-2xl border-2 border-white/20 shadow-2xl overflow-hidden"
                    >
                        <div className="py-2">
                            {Object.entries(LANGUAGES).map(([code, lang]) => (
                                <button
                                    key={code}
                                    onClick={() => handleLanguageChange(code as Language)}
                                    className={`w-full px-5 py-3.5 text-left transition-all flex items-center justify-between group ${language === code
                                            ? 'bg-green-600/30 border-l-4 border-green-500'
                                            : 'hover:bg-white/10 border-l-4 border-transparent'
                                        }`}
                                >
                                    <div className="flex flex-col">
                                        <span className={`text-base font-bold ${language === code ? 'text-green-400' : 'text-white'
                                            }`}>
                                            {lang.nativeName}
                                        </span>
                                        <span className={`text-xs ${language === code ? 'text-green-400/70' : 'text-white/50'
                                            } group-hover:text-white/70`}>
                                            {lang.name}
                                        </span>
                                    </div>
                                    {language === code && (
                                        <div className="w-3 h-3 rounded-full bg-green-400 shadow-lg shadow-green-400/50" />
                                    )}
                                </button>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}