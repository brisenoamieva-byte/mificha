"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FileSignature,
  LayoutDashboard,
  LineChart,
  Mail,
  MessageCircle,
  ClipboardList,
  Eye,
  Settings,
  Wallet,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { PitchDeckNavLink } from "@/components/dashboard/pitch-deck-nav-link";
import { useDashboard } from "@/components/dashboard/dashboard-context";
import { canViewPartnershipLedger } from "@/lib/partnership-access";
import { canViewVisoriaRoster } from "@/lib/visoria-access";
import { canAccessWhatsAppInbox } from "@/lib/whatsapp-inbox-access";

const navItems = [
  { href: "/fut/dashboard", label: "Inicio", icon: LayoutDashboard },
  { href: "/fut/dashboard/diagnostico", label: "Diagnósticos", icon: ClipboardList },
  { href: "/fut/dashboard/plantel", label: "Plantel", icon: Users },
  { href: "/fut/dashboard/plantel/tutores", label: "Avisos a tutores", icon: Mail },
  { href: "/fut/dashboard/partidos", label: "Partidos", icon: Trophy },
  { href: "/fut/dashboard/rendimiento", label: "Rendimiento", icon: LineChart },
  { href: "/fut/dashboard/configuracion", label: "Configuración", icon: Settings },
];

interface DashboardSidebarProps {
  open: boolean;
  onClose: () => void;
}

export function DashboardSidebar({ open, onClose }: DashboardSidebarProps) {
  const pathname = usePathname();
  const { isGphEvaluator, profile } = useDashboard();
  const staffUser = { id: profile?.id, email: profile?.email };
  const canSeeVisorias = canViewVisoriaRoster(staffUser);
  const canSeeLedger = canViewPartnershipLedger(staffUser);
  const canSeeWhatsAppInbox = canAccessWhatsAppInbox(staffUser);

  const content = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-mf-border px-4 py-4 lg:hidden">
        <BrandLogo />
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-2 text-mf-text-secondary hover:bg-black/[0.04]"
          aria-label="Cerrar menú"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {canSeeVisorias ? (
          <Link
            href="/fut/dashboard/visorias"
            onClick={onClose}
            className={
              pathname.startsWith("/fut/dashboard/visorias")
                ? "mf-nav-link-active"
                : "mf-nav-link"
            }
          >
            <Eye className="h-[18px] w-[18px] shrink-0" />
            Visorías
          </Link>
        ) : null}
        {canSeeWhatsAppInbox ? (
          <Link
            href="/fut/interno/whatsapp"
            onClick={onClose}
            className={
              pathname.startsWith("/fut/interno/whatsapp")
                ? "mf-nav-link-active"
                : "mf-nav-link"
            }
          >
            <MessageCircle className="h-[18px] w-[18px] shrink-0" />
            WhatsApp
          </Link>
        ) : null}
        {canSeeVisorias || canSeeLedger ? (
          <Link
            href="/fut/dashboard/cartas"
            onClick={onClose}
            className={
              pathname.startsWith("/fut/dashboard/cartas")
                ? "mf-nav-link-active"
                : "mf-nav-link"
            }
          >
            <FileSignature className="h-[18px] w-[18px] shrink-0" />
            Cartas GPH
          </Link>
        ) : null}
        {canSeeLedger ? (
          <>
            <Link
              href="/fut/interno/socios"
              onClick={onClose}
              className={
                pathname.startsWith("/fut/interno/socios")
                  ? "mf-nav-link-active"
                  : "mf-nav-link"
              }
            >
              <Users className="h-[18px] w-[18px] shrink-0" />
              Socios · cuentas
            </Link>
            <Link
              href="/fut/dashboard/cobros"
              onClick={onClose}
              className={
                pathname.startsWith("/fut/dashboard/cobros")
                  ? "mf-nav-link-active"
                  : "mf-nav-link"
              }
            >
              <Wallet className="h-[18px] w-[18px] shrink-0" />
              Ganancias
            </Link>
          </>
        ) : null}
        {navItems.map(({ href, label, icon: Icon }) => {
          const itemLabel =
            href === "/fut/dashboard/diagnostico" && isGphEvaluator
              ? "Diagnósticos GPH"
              : label;
          const isActive =
            href === "/fut/dashboard"
              ? pathname === href
              : href === "/fut/dashboard/plantel"
                ? pathname === href
                : pathname.startsWith(href);

          return (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              className={isActive ? "mf-nav-link-active" : "mf-nav-link"}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              {itemLabel}
            </Link>
          );
        })}
        <PitchDeckNavLink onClose={onClose} />
      </nav>
    </div>
  );

  return (
    <>
      <aside className="hidden w-[240px] shrink-0 border-r border-mf-border bg-mf-surface lg:block">
        <div className="sticky top-0 flex h-screen flex-col">
          <div className="border-b border-mf-border px-4 py-4">
            <BrandLogo />
          </div>
          {content}
        </div>
      </aside>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            onClick={onClose}
            aria-label="Cerrar menú"
          />
          <aside className="relative flex h-full max-h-dvh w-[280px] max-w-[85vw] flex-col border-r border-mf-border bg-mf-surface mf-safe-top mf-safe-bottom">
            {content}
          </aside>
        </div>
      ) : null}
    </>
  );
}
