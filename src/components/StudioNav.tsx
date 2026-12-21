'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PenTool, Grid, Box } from 'lucide-react';

const NAV_ITEMS = [
  {
    href: '/pola-nalar',
    label: 'Pola Nalar',
    badge: '2D',
    icon: PenTool,
  },
  {
    href: '/seratus-dunia',
    label: 'Seratus Dunia',
    badge: '16-Bit',
    icon: Grid,
  },
  {
    href: '/nalarupa-lab',
    label: 'Nalarupa Lab',
    badge: '3D',
    icon: Box,
  },
];

export default function StudioNav() {
  const pathname = usePathname();

  if (pathname === '/login') return null;

  return (
    <header className="border-b border-zinc-800 bg-zinc-950/90 backdrop-blur sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 shrink-0">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
          <span className="font-bold text-xs sm:text-sm tracking-tight text-zinc-100">
            STUDIO
          </span>
        </div>

        <nav className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition shrink-0 ${
                  isActive
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
                <span className="hidden sm:inline px-1.5 py-0.5 text-[10px] rounded bg-zinc-800 text-zinc-300">
                  {item.badge}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
