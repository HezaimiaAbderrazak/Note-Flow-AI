import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Search, PenLine, Filter, Sparkles } from "lucide-react";
import { useListNotes, useCreateNote } from "@workspace/api-client-react";
import { useDebounce } from "@/hooks/use-debounce";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { NoteCard } from "@/components/notes/NoteCard";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

interface BoardProps {
  filter?: "all" | "pinned" | "archived" | "trash";
}

export default function Board({ filter = "all" }: BoardProps) {
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [activeFilter, setActiveFilter] = useState<string>(filter);
  
  const createNote = useCreateNote();

  // Reset active filter when route prop changes
  useEffect(() => {
    setActiveFilter(filter);
  }, [filter]);

  const { data: notes, isLoading } = useListNotes(
    { 
      filter: activeFilter === "all" ? undefined : activeFilter as any,
      search: debouncedSearch || undefined 
    }
  );

  // Keyboard shortcut (N)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      if (
        e.target instanceof HTMLInputElement || 
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLElement && e.target.isContentEditable
      ) {
        return;
      }

      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        handleCreateNote();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleCreateNote = () => {
    createNote.mutate(
      { data: { title: "", content: "" } },
      {
        onSuccess: (note) => {
          setLocation(`/note/${note.id}`);
        },
      }
    );
  };

  // Group notes if showing all
  const pinnedNotes = notes?.filter(n => n.isPinned) || [];
  const otherNotes = notes?.filter(n => !n.isPinned) || [];
  
  const showCategories = activeFilter === "all" && debouncedSearch === "" && pinnedNotes.length > 0;

  return (
    <div className="flex flex-col h-full relative">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-xl border-b border-border p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-2 w-full md:w-auto">
          <SidebarTrigger className="md:hidden" />
          <h1 className="text-2xl font-bold tracking-tight capitalize flex-1">
            {activeFilter === "all" ? "Notes" : activeFilter}
          </h1>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative w-full md:w-64">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search notes..."
              className="pl-9 bg-muted/50 border-transparent focus-visible:border-primary transition-all"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          
          {filter === "all" && (
            <ToggleGroup 
              type="single" 
              value={activeFilter} 
              onValueChange={(val) => val && setActiveFilter(val)}
              className="hidden sm:flex"
            >
              <ToggleGroupItem value="all" className="text-xs">All</ToggleGroupItem>
              <ToggleGroupItem value="pinned" className="text-xs">Pinned</ToggleGroupItem>
            </ToggleGroup>
          )}

          {filter !== "trash" && filter !== "archived" && (
            <Button onClick={handleCreateNote} disabled={createNote.isPending} size="icon" className="shrink-0 md:hidden">
              <Plus className="h-4 w-4" />
            </Button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <div className="p-4 md:p-6 lg:p-8 flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4 space-y-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="break-inside-avoid mb-4">
                <Skeleton className={`w-full rounded-xl ${i % 3 === 0 ? 'h-64' : i % 2 === 0 ? 'h-48' : 'h-32'}`} />
              </div>
            ))}
          </div>
        ) : notes && notes.length > 0 ? (
          <div className="animate-in fade-in duration-500">
            {showCategories ? (
              <>
                <div className="mb-8">
                  <h2 className="text-sm font-medium text-muted-foreground mb-4 uppercase tracking-wider flex items-center gap-2">
                    <Pin className="h-3 w-3" /> Pinned
                  </h2>
                  <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4">
                    {pinnedNotes.map((note, idx) => (
                      <NoteCard key={note.id} note={note} index={idx} />
                    ))}
                  </div>
                </div>
                
                {otherNotes.length > 0 && (
                  <div>
                    <h2 className="text-sm font-medium text-muted-foreground mb-4 uppercase tracking-wider">
                      Others
                    </h2>
                    <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4">
                      {otherNotes.map((note, idx) => (
                        <NoteCard key={note.id} note={note} index={idx} />
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4">
                <AnimatePresence>
                  {notes.map((note, idx) => (
                    <NoteCard key={note.id} note={note} index={idx} />
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
        ) : (
          <div className="h-full flex items-center justify-center">
            {search ? (
              <EmptyState 
                title="No results found" 
                description={`We couldn't find any notes matching "${search}".`} 
                icon={Search}
              />
            ) : (
              <EmptyState 
                title={
                  activeFilter === "trash" ? "Trash is empty" : 
                  activeFilter === "archived" ? "No archived notes" : 
                  "Your mind is a blank slate"
                }
                description={
                  activeFilter === "trash" ? "Deleted notes will appear here." : 
                  activeFilter === "archived" ? "Archived notes will appear here." : 
                  "Capture your thoughts, ideas, and tasks. Press 'N' anytime to start writing."
                }
                actionLabel={filter === "all" ? "Create your first note" : undefined}
                onAction={filter === "all" ? handleCreateNote : undefined}
                icon={Sparkles}
              />
            )}
          </div>
        )}
      </div>

      {/* Floating Action Button for desktop (when no header button) */}
      {filter !== "trash" && filter !== "archived" && (
        <motion.div 
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.5, type: "spring" }}
          className="fixed bottom-8 right-8 hidden md:block"
        >
          <Button 
            size="lg" 
            className="rounded-full shadow-xl h-14 w-14 p-0 hover:scale-105 transition-transform"
            onClick={handleCreateNote}
            disabled={createNote.isPending}
          >
            <PenLine className="h-6 w-6" />
          </Button>
        </motion.div>
      )}
    </div>
  );
}

// Need to import Plus and Pin for the above
import { Plus, Pin } from "lucide-react";
