import { CalendarRange, LayoutDashboard, ScanSearch, Waypoints, BookOpenText } from "lucide-react";

export const navItems = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/change-explorer", label: "Change Explorer", icon: ScanSearch },
  { href: "/timeline", label: "Timeline", icon: CalendarRange },
  { href: "/impact-analysis", label: "Impact Analysis", icon: Waypoints },
  { href: "/methodology", label: "Methodology", icon: BookOpenText },
] as const;
