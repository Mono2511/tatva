"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Leaf } from "lucide-react";
import { useTranslate } from "@/lib/hooks/use-translate";

export function Footer() {
    const copyright = useTranslate("Tatva Project. All rights reserved.");
    const privacyPolicy = useTranslate("Privacy Policy");
    const termsOfService = useTranslate("Terms of Service");
    const contact = useTranslate("Contact");

    return (
        <footer className="bg-white border-t border-slate-100 py-12">
            <div className="container px-4 md:px-6">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6 }}
                    className="flex flex-col md:flex-row justify-between items-center gap-6"
                >
                    <div className="flex items-center gap-2">
                        <Leaf className="w-6 h-6 text-green-700" />
                        <span className="text-xl font-bold text-slate-900">Tatva</span>
                    </div>

                    <div className="text-sm text-slate-500">
                        © {new Date().getFullYear()} {copyright}
                    </div>

                    <div className="flex gap-6">
                        <Link href="#" className="text-sm text-slate-500 hover:text-green-700 transition-colors">{privacyPolicy}</Link>
                        <Link href="#" className="text-sm text-slate-500 hover:text-green-700 transition-colors">{termsOfService}</Link>
                        <Link href="#" className="text-sm text-slate-500 hover:text-green-700 transition-colors">{contact}</Link>
                    </div>
                </motion.div>
            </div>
        </footer>
    );
}
