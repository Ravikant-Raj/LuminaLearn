import { MobileCard, type MobileCardProps } from "@/components/mobile/MobileCard";

export interface MobileGridProps {
  items: Array<MobileCardProps & { id: string }>;
}

export function MobileGrid({ items }: MobileGridProps) {
  return (
    <div className="flex flex-col gap-2 p-4 sm:grid sm:grid-cols-2 sm:gap-3 md:grid-cols-3">
      {items.map(({ id, ...item }) => (
        <MobileCard key={id} {...item} />
      ))}
    </div>
  );
}