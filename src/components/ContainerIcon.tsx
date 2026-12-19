import {
  BookOpen,
  Bot,
  BriefcaseBusiness,
  Code2,
  Compass,
  Folder,
  Globe,
  GraduationCap,
  Layers,
  Mail,
  MessageCircle,
  Music2,
  Sparkles,
  Star,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { ContainerIconId } from "@/lib/types";

export const CONTAINER_ICON_MAP: Record<ContainerIconId, LucideIcon> = {
  sparkles: Sparkles,
  bot: Bot,
  globe: Globe,
  message: MessageCircle,
  code: Code2,
  wrench: Wrench,
  briefcase: BriefcaseBusiness,
  folder: Folder,
  layers: Layers,
  book: BookOpen,
  mail: Mail,
  compass: Compass,
  music: Music2,
  star: Star,
  zap: Zap,
  graduation: GraduationCap,
};

export function ContainerIconGlyph({
  icon,
  size = 20,
  strokeWidth = 1.9,
}: {
  icon: ContainerIconId;
  size?: number;
  strokeWidth?: number;
}) {
  const Icon = CONTAINER_ICON_MAP[icon] ?? Folder;
  return <Icon size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
}
