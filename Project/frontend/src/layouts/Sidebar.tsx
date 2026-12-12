import { Activity, BookOpen, FlaskConical, GitBranch, HeartPulse, LayoutDashboard, Server, Settings2, Siren, ArrowLeftRight, type LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/cn'
import { useAnomalies } from '@/features/anomalies/queries'
import { useIncidents } from '@/features/incidents/queries'
import { AccountMenu } from './AccountMenu'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  badge?: 'incidents' | 'anomalies'
}

const PRIMARY: NavItem[] = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { to: '/providers', label: 'Providers', icon: Server },
  { to: '/routing', label: 'Routing', icon: GitBranch },
  { to: '/anomalies', label: 'Anomalies', icon: Activity, badge: 'anomalies' },
  { to: '/incidents', label: 'Incidents', icon: Siren, badge: 'incidents' },
  { to: '/simulation', label: 'Simulation', icon: FlaskConical },
  { to: '/system-health', label: 'System Health', icon: HeartPulse },
]

const SECONDARY: NavItem[] = [
  { to: '/docs', label: 'Documentation', icon: BookOpen },
  { to: '/environment', label: 'Environment', icon: Settings2 },
]

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex h-8 items-center gap-2.5 rounded-sm px-2.5 text-[12.5px] font-medium transition-colors',
    isActive ? 'bg-accent-bg text-accent' : 'text-fg-2 hover:bg-surface-3 hover:text-fg',
  )

function CountBadge({ count, label }: { count: number; label: string }) {
  if (!count) return null
  return (
    <span aria-label={`${count} active ${label}`} className="ml-auto min-w-[18px] rounded-xs bg-err px-1 text-center text-[10.5px] font-semibold leading-[16px] text-white">
      {count}
    </span>
  )
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const incidents = useIncidents({ state: 'ACTIVE' })
  const anomalies = useAnomalies({ state: 'ACTIVE' })
  const counts = { incidents: incidents.data?.length ?? 0, anomalies: anomalies.data?.length ?? 0 }

  return (
    <div className="flex h-full w-[212px] flex-col border-r border-line bg-surface">
      <div className="flex h-12 items-center gap-2 border-b border-line px-4">
        <svg width="22" height="22" viewBox="0 0 32 32" aria-hidden>
          <rect width="32" height="32" rx="6" fill="var(--fg)" />
          <path d="M7 9h9a5 5 0 0 1 0 10H7M7 9v15M16 19l8 5M16 19l8-6" fill="none" stroke="var(--bg)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div className="leading-tight">
          <div className="text-[13.5px] font-semibold text-fg">PayRouteX</div>
          <div className="text-[10px] uppercase tracking-wider text-fg-3">Control plane</div>
        </div>
      </div>
      <nav aria-label="Primary" className="flex-1 space-y-0.5 overflow-y-auto p-2">
        {PRIMARY.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === '/'} className={linkClass} onClick={onNavigate}>
            <n.icon size={15} aria-hidden />
            {n.label}
            {n.badge && <CountBadge count={counts[n.badge]} label={n.badge} />}
          </NavLink>
        ))}
        <div className="eyebrow px-2.5 pb-1 pt-4">Reference</div>
        {SECONDARY.map((n) => (
          <NavLink key={n.to} to={n.to} className={linkClass} onClick={onNavigate}>
            <n.icon size={15} aria-hidden />
            {n.label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-line p-2">
        <AccountMenu />
      </div>
    </div>
  )
}
