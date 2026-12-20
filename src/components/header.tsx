'use client';

import Link from 'next/link';
import { Leaf } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarTrigger,
} from '@/components/ui/menubar';

const navLinks = [
  { href: '/', label: 'Crop Rec' },
  { href: '/pest-diagnosis', label: 'Diagnosis' },
  { href: '/soil-fertilizer', label: 'Soil & Fertilizer' },
  { href: '/analytics', label: 'Analytics' },
  { href: '/geospatial', label: 'Geospatial' },
  { href: '/assistant', label: 'AI Assistant' },
  { href: '/about', label: 'About' },
];

export function Header() {
  const pathname = usePathname();

  return (
    <header className="bg-card border-b sticky top-0 z-50">
      <div className="container mx-auto flex items-center justify-between p-4 gap-4">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg shrink-0">
          <Leaf className="h-6 w-6 text-primary" />
          AgriAdvise
        </Link>
        <nav className="hidden lg:flex items-center gap-5">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'text-sm font-medium transition-colors hover:text-primary whitespace-nowrap',
                pathname === link.href
                  ? 'text-primary'
                  : 'text-muted-foreground'
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="lg:hidden">
          <Menubar className="bg-transparent border-none">
            <MenubarMenu>
              <MenubarTrigger className="focus:bg-accent">Menu</MenubarTrigger>
              <MenubarContent>
                {navLinks.map((link) => (
                  <Link key={link.href} href={link.href} passHref>
                    <MenubarItem
                      className={cn(
                        pathname === link.href ? 'bg-accent' : ''
                      )}
                    >
                      {link.label}
                    </MenubarItem>
                  </Link>
                ))}
              </MenubarContent>
            </MenubarMenu>
          </Menubar>
        </div>
      </div>
    </header>
  );
}
