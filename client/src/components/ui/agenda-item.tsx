import { Clock, User } from "lucide-react";

interface AgendaItemProps {
  time: string;
  title: string;
  speaker?: string;
  description?: string;
  isBreak?: boolean;
}

export function AgendaItem({ time, title, speaker, description, isBreak = false }: AgendaItemProps) {
  const isBreakSession = title.toLowerCase().includes("break") || title.toLowerCase().includes("lunch");
  
  return (
    <div 
      className={`flex gap-6 p-4 rounded-lg transition-colors ${
        isBreakSession 
          ? "bg-muted/50" 
          : "hover-elevate bg-card border border-card-border"
      }`}
      data-testid={`agenda-item-${title.toLowerCase().replace(/\s+/g, "-")}`}
    >
      <div className="flex-shrink-0 w-24 text-right">
        <div className="flex items-center justify-end gap-2">
          <Clock className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">{time}</span>
        </div>
      </div>
      
      <div className="flex-1 space-y-1">
        <h3 className={`font-semibold ${isBreakSession ? "text-muted-foreground" : ""}`}>
          {title}
        </h3>
        {speaker && (
          <div className="flex items-center gap-2 text-sm text-gold-dark dark:text-gold">
            <User className="h-3.5 w-3.5" />
            <span>{speaker}</span>
          </div>
        )}
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
    </div>
  );
}
