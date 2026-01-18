import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Loader2, ChevronDown, Image as ImageIcon } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

interface UpdatesProps {
  profile: {
    user: {
      id: string;
    };
  };
}

interface Update {
  id: string;
  title: string;
  content: string;
  imageUrl?: string;
  createdAt: string;
}

export default function UpdatesPage({ profile }: UpdatesProps) {
  const { data: updates, isLoading } = useQuery<Update[]>({
    queryKey: ['/api/updates'],
  });

  if (isLoading) {
    return (
      <div className="p-6 md:p-8">
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-gold-dark" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold font-display">Speaker Updates</h1>
        <p className="text-muted-foreground mt-1">Stay informed about the latest news and announcements.</p>
      </div>

      {updates && updates.length > 0 ? (
        <Accordion type="single" collapsible className="space-y-4">
          {updates.map((update) => (
            <AccordionItem key={update.id} value={update.id} className="border rounded-lg overflow-hidden">
              <AccordionTrigger className="px-4 py-4 hover:no-underline hover:bg-muted/50">
                <div className="flex items-center gap-4 flex-1 text-left">
                  <div className="h-16 w-24 bg-gold/10 rounded flex items-center justify-center flex-shrink-0">
                    <ImageIcon className="h-6 w-6 text-gold-dark" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {new Date(update.createdAt).toLocaleDateString('en-US', { 
                        month: 'numeric', 
                        day: 'numeric', 
                        year: 'numeric' 
                      })}
                    </p>
                    <h3 className="font-semibold">{update.title}</h3>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-4 pb-4">
                <div className="prose prose-sm max-w-none dark:prose-invert">
                  <p className="whitespace-pre-wrap">{update.content}</p>
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      ) : (
        <Card className="p-8 text-center">
          <ImageIcon className="h-16 w-16 text-gold-dark mx-auto mb-4 opacity-50" />
          <h2 className="text-xl font-semibold mb-2">No Updates Yet</h2>
          <p className="text-muted-foreground max-w-md mx-auto">
            Check back soon for important announcements and updates about the Goal Achievers Summit.
          </p>
        </Card>
      )}
    </div>
  );
}
