import * as React from "react"
import { cn } from "@/lib/utils"

export function TibebBorder({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("w-full h-2 overflow-hidden", className)}>
      <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 120 8">
        <defs>
          <pattern id="tibeb-weave" width="24" height="8" patternUnits="userSpaceOnUse">
            <rect width="24" height="8" fill="var(--primary)" opacity="0.16" />
            <path d="M0 4 L6 0 L12 4 L6 8 Z" fill="var(--primary)" opacity="0.85" />
            <path d="M12 4 L18 0 L24 4 L18 8 Z" fill="var(--secondary)" opacity="0.85" />
            <circle cx="6" cy="4" r="1.3" fill="var(--gold)" />
            <circle cx="18" cy="4" r="1.3" fill="var(--gold)" />
          </pattern>
        </defs>
        <rect width="120" height="8" fill="url(#tibeb-weave)" />
      </svg>
    </div>
  )
}

export function TelehealthHeroIllustration({
  className,
  alt = "Virtual consultation illustration",
}: {
  className?: string
  alt?: string
}) {
  return (
    <svg
      viewBox="0 0 420 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={alt}
      className={cn("w-full h-auto", className)}
    >
      <rect x="16" y="24" width="388" height="272" rx="24" fill="var(--card)" stroke="var(--border)" strokeWidth="2" />
      <rect x="36" y="46" width="348" height="36" rx="10" fill="var(--muted)" />
      <circle cx="58" cy="64" r="6" fill="var(--secondary)" />
      <rect x="74" y="59" width="110" height="10" rx="5" fill="var(--primary)" opacity="0.3" />
      <rect x="308" y="56" width="60" height="16" rx="8" fill="var(--status-completed-bg)" />
      <circle cx="320" cy="64" r="3" fill="var(--success)" />

      {/* Main doctor video frame */}
      <rect x="36" y="98" width="224" height="176" rx="16" fill="var(--accent)" />
      <circle cx="148" cy="156" r="32" fill="var(--primary)" opacity="0.22" />
      <circle cx="148" cy="148" r="18" fill="var(--primary)" opacity="0.9" />
      <path d="M112 214 C112 192 184 192 184 214 L184 234 L112 234 Z" fill="var(--primary)" opacity="0.9" />
      <path d="M134 196 C134 214 162 214 162 196" stroke="var(--gold)" strokeWidth="3" strokeLinecap="round" />
      <circle cx="148" cy="216" r="4" fill="var(--gold)" />

      {/* Patient preview & clinical card */}
      <rect x="276" y="98" width="108" height="92" rx="14" fill="var(--muted)" stroke="var(--border)" />
      <circle cx="330" cy="134" r="14" fill="var(--secondary)" opacity="0.9" />
      <path d="M306 174 C306 158 354 158 354 174 Z" fill="var(--secondary)" opacity="0.75" />

      {/* Vital / prescription summary pill */}
      <rect x="276" y="204" width="108" height="70" rx="14" fill="var(--card)" stroke="var(--border)" />
      <rect x="290" y="220" width="52" height="8" rx="4" fill="var(--primary)" opacity="0.75" />
      <rect x="290" y="236" width="78" height="7" rx="3.5" fill="var(--muted-foreground)" opacity="0.4" />
      <rect x="290" y="250" width="64" height="7" rx="3.5" fill="var(--secondary)" opacity="0.7" />

      {/* Bottom call controls bar */}
      <circle cx="116" cy="252" r="12" fill="var(--card)" stroke="var(--border)" />
      <circle cx="148" cy="252" r="12" fill="var(--secondary)" />
      <circle cx="180" cy="252" r="12" fill="var(--card)" stroke="var(--border)" />
    </svg>
  )
}

export function EmptyStateIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("w-28 h-24", className)}
    >
      <circle cx="60" cy="48" r="40" fill="var(--accent)" />
      <rect x="34" y="26" width="52" height="44" rx="10" fill="var(--card)" stroke="var(--border)" strokeWidth="2" />
      <path d="M44 42 H76" stroke="var(--primary)" strokeWidth="3" strokeLinecap="round" opacity="0.55" />
      <path d="M44 52 H66" stroke="var(--secondary)" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
      <circle cx="80" cy="64" r="12" fill="var(--gold-surface)" stroke="var(--gold)" strokeWidth="2" />
      <path d="M80 59 V69 M75 64 H85" stroke="var(--gold-foreground)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}
