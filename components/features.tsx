"use client";

import { motion } from "framer-motion";
import { Sprout, Activity, Cpu, ScanLine, Smartphone, Zap } from "lucide-react";
import { useTranslate } from "@/lib/hooks/use-translate";

const features = [
  {
    title: "AI Diagnostics",
    description:
      "Instant disease detection using advanced computer vision models. Get accurate cures and flakes.",
    icon: ScanLine,
    color: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  },
  {
    title: "Hardware Tools",
    description:
      "IoT-enabled sensors and devices for real-time soil and crop monitoring.",
    icon: Cpu,
    color: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  },
  {
    title: "Crop Monitoring",
    description:
      "Continuous surveillance of crop health to prevent outbreaks before they spread.",
    icon: Activity,
    color: "bg-green-500/10 text-green-400 border-green-500/20",
  },
  {
    title: "Modern Treatments",
    description:
      "Receive precise chemical and organic fixing suggestions tailored to your specific crop data.",
    icon: Sprout,
    color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  },
  {
    title: "Mobile Integration",
    description:
      "Access all data and diagnostics on the go with our dedicated mobile application.",
    icon: Smartphone,
    color: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  },
  {
    title: "Fast Response",
    description:
      "Real-time alerts and rapid response mechanisms to save your harvest.",
    icon: Zap,
    color: "bg-rose-500/10 text-rose-400 border-rose-500/20",
  },
];

function FeatureCard({
  feature,
  idx,
}: {
  feature: (typeof features)[0];
  idx: number;
}) {
  const title = useTranslate(feature.title);
  const description = useTranslate(feature.description);

  return (
    <motion.div
      variants={item}
      className="group p-8 rounded-3xl border border-white/10 bg-white/5 backdrop-blur-md hover:bg-white/10 hover:border-white/20 transition-all duration-300"
    >
      <div
        className={`w-14 h-14 rounded-2xl ${feature.color} border flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}
      >
        <feature.icon className="w-7 h-7" />
      </div>
      <h3 className="text-xl font-bold mb-3 text-white">{title}</h3>
      <p className="text-white/60 leading-relaxed">{description}</p>
    </motion.div>
  );
}

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

export function Features() {
  const heading = useTranslate("Comprehensive Agricultural Tools");
  const description = useTranslate(
    "We provide everything you need to maintain healthy crops and maximize yield through technology.",
  );

  return (
    <section
      id="features"
      className="py-24 relative overflow-hidden bg-black min-h-screen flex items-center"
    >
      {" "}
      {/* Background Video */}
      <div className="absolute inset-0 z-0">
        <video
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover opacity-80"
        >
          <source src="/bgvideo.mp4" type="video/mp4" />
        </video>
        {/* Lighter Dark Overlay for better video visibility */}
        <div className="absolute inset-0 bg-black/30 backdrop-blur-[0.5px]" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/60" />
      </div>
      <div className="container px-4 md:px-6 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-3xl md:text-5xl font-bold mb-6 text-white"
          >
            {heading}
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-lg text-white/70"
          >
            {description}
          </motion.p>
        </div>

        <motion.div
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-100px" }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
        >
          {features.map((feature, idx) => (
            <FeatureCard key={idx} feature={feature} idx={idx} />
          ))}
        </motion.div>
      </div>
    </section>
  );
}
