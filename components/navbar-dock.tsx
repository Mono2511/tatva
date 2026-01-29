"use client";

import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  LayoutDashboard,
  PlusCircle,
  User,
  LogIn,
  LogOut,
  FileWarning,
  ClipboardList,
  Microscope,
  Worm,
  MapPin,
  TrendingUp,
  Wallet,
  Activity,
} from "lucide-react";
import { useState, useEffect } from "react";
import { auth } from "@/lib/firebase";
import {
  onAuthStateChanged,
  signOut,
  User as FirebaseUser,
} from "firebase/auth";

type NavItem = {
  name: string;
  icon: any;
  href?: string;
  action?: () => void;
};

export function NavbarDock() {
  const pathname = usePathname();
  const router = useRouter();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push("/");
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  if (pathname === "/auth") return null;

  const navItems: NavItem[] = [
    { name: "Home", icon: Home, href: "/" },
    { name: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
    { name: "Create", icon: PlusCircle, href: "/property/create" },
  ];

  if (!loading) {
    if (user) {
      navItems.push({
        name: "Report Issue",
        icon: FileWarning,
        href: "/report",
      });
      navItems.push({ name: "Reports", icon: ClipboardList, href: "/reports" });
      navItems.push({
        name: "AI Analyzer",
        icon: Microscope,
        href: "/analyze",
      });
      navItems.push({ name: "AI Diagnose", icon: Worm, href: "/diagnose" });
      navItems.push({ name: "Yield Map", icon: MapPin, href: "/map" });
      navItems.push({
        name: "Crop Health",
        icon: Activity,
        href: "/crop-health",
      });
      navItems.push({
        name: "Yield Estimate",
        icon: TrendingUp,
        href: "/yield-estimate",
      });
      navItems.push({ name: "Micro Loans", icon: Wallet, href: "/loans" });
      navItems.push({ name: "Profile", icon: User, href: "/profile" });
      navItems.push({
        name: "Logout",
        icon: LogOut,
        action: handleLogout,
      } as any);
    } else {
      navItems.push({ name: "Sign Up", icon: LogIn, href: "/auth" });
    }
  }

  if (pathname === "/auth") return null;

  return (
    <div className="fixed left-6 top-1/2 -translate-y-1/2 z-50 pointer-events-none md:pointer-events-auto">
      <motion.div
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="flex flex-col items-center gap-3 px-3 py-6 bg-white/5 backdrop-blur-2xl border border-white/10 rounded-full shadow-2xl shadow-black/50 pointer-events-auto"
      >
        {navItems.map((item, index) => {
          const isActive = item.href ? pathname === item.href : false;
          const isHovered = hoveredIndex === index;

          // Common Content Wrapper
          const Content = (
            <motion.div
              onHoverStart={() => setHoveredIndex(index)}
              onHoverEnd={() => setHoveredIndex(null)}
              className="relative flex items-center justify-center w-10 h-10 rounded-full cursor-pointer group"
              onClick={item.action ? item.action : undefined}
            >
              {/* Tooltip */}
              <AnimatePresence>
                {isHovered && (
                  <motion.div
                    initial={{ opacity: 0, x: 10, y: "-50%" }}
                    animate={{ opacity: 1, x: 20, y: "-50%" }}
                    exit={{ opacity: 0, x: 10, y: "-50%" }}
                    className="absolute top-1/2 left-full whitespace-nowrap px-4 py-2 rounded-xl bg-black/90 border border-white/10 text-white text-[10px] uppercase tracking-[0.2em] font-light backdrop-blur-md shadow-2xl z-50"
                  >
                    {item.name}
                    {/* Tooltip Arrow pointing left */}
                    <div className="absolute top-1/2 -left-1 -translate-y-1/2 w-2 h-2 bg-black/90 rotate-45 border-l border-b border-white/10"></div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Icon Container */}
              <motion.div
                animate={{
                  scale: isHovered ? 1.2 : 1,
                  x: isHovered ? 5 : 0, // Slight nudge right on hover
                }}
                transition={{ type: "spring", stiffness: 400, damping: 25 }}
                className={`relative z-10 p-2.5 rounded-full transition-all duration-500 ${
                  isActive
                    ? "bg-green-500 text-black shadow-[0_0_20px_-5px_rgba(34,197,94,0.6)]"
                    : item.name === "Logout"
                      ? "bg-red-500/10 text-red-500 group-hover:bg-red-500 group-hover:text-white"
                      : "bg-white/5 text-white/40 group-hover:bg-white/10 group-hover:text-white"
                }`}
              >
                <item.icon
                  className={`w-4 h-4 ${isActive ? "stroke-[2.5px]" : "stroke-2"}`}
                />
              </motion.div>
            </motion.div>
          );

          return item.href ? (
            <Link key={item.name} href={item.href}>
              {Content}
            </Link>
          ) : (
            <div key={item.name}>{Content}</div>
          );
        })}
      </motion.div>
    </div>
  );
}
