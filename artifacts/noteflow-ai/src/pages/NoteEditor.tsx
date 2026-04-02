import { useState, useEffect, useRef } from "react";
import { useParams, useLocation } from "wouter";
import { useGetNote, useUpdateNote, useAutoTagNote, useSummarizeNote, useDeleteNote, useAddTagToNote, useRemoveTagFromNote } from "@workspace/api-client-react";
import { useDebounce } from "@/hooks/use-debounce";
import { useQueryClient } from "@tanstack/react-query";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ColorPicker } from "@/components/notes/ColorPicker";
import { ArrowLeft, Sparkles, Loader2, List, Trash2, Tag as TagIcon, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";

export default function NoteEditor() {
  const { id } = useParams<{ id: string }>();
  const noteId = parseInt(id || "0", 10);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: note, isLoading } = useGetNote(noteId);
  const updateNote = useUpdateNote();
  const deleteNote = useDeleteNote();
  const autoTag = useAutoTagNote();
  const summarize = useSummarizeNote();
  const addTag = useAddTagToNote();
  const removeTag = useRemoveTagFromNote();

  // Local state for editing
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [summaryData, setSummaryData] = useState<any>(null);
  
  const debouncedTitle = useDebounce(title, 1000);
  const debouncedContent = useDebounce(content, 1000);
  
  const initializedRef = useRef(false);
  const lastSavedRef = useRef({ title: "", content: "" });
  const mutateFnRef = useRef(updateNote.mutate);
  mutateFnRef.current = updateNote.mutate;

  // Initialize from server data
  useEffect(() => {
    if (note && !initializedRef.current) {
      setTitle(note.title || "");
      setContent(note.content || "");
      lastSavedRef.current = { title: note.title || "", content: note.content || "" };
      initializedRef.current = true;
    }
  }, [note]);

  // Auto-save
  useEffect(() => {
    if (!initializedRef.current || !noteId) return;

    const hasChanged = 
      debouncedTitle !== lastSavedRef.current.title || 
      debouncedContent !== lastSavedRef.current.content;

    if (hasChanged) {
      mutateFnRef.current(
        { id: noteId, data: { title: debouncedTitle, content: debouncedContent } },
        {
          onSuccess: () => {
            lastSavedRef.current = { title: debouncedTitle, content: debouncedContent };
          }
        }
      );
    }
  }, [debouncedTitle, debouncedContent, noteId]);

  const handleDelete = () => {
    deleteNote.mutate(
      { id: noteId },
      {
        onSuccess: () => {
          toast({ title: "Note deleted" });
          setLocation("/");
        }
      }
    );
  };

  const handleAutoTag = () => {
    autoTag.mutate(
      { id: noteId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/notes", noteId] });
          toast({ title: "Tags generated ✨", description: "AI has tagged your note." });
        },
        onError: () => {
          toast({ variant: "destructive", title: "Error", description: "Failed to generate tags." });
        }
      }
    );
  };

  const handleSummarize = () => {
    summarize.mutate(
      { id: noteId },
      {
        onSuccess: (data) => {
          setSummaryData(data);
          toast({ title: "Summary generated ✨" });
        },
        onError: () => {
          toast({ variant: "destructive", title: "Error", description: "Failed to summarize note." });
        }
      }
    );
  };

  if (isLoading || !note) {
    return (
      <div className="flex-1 flex flex-col p-6 space-y-6">
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-background overflow-hidden relative">
      {note.color && (
        <div 
          className="absolute inset-0 pointer-events-none opacity-5 transition-colors duration-500" 
          style={{ backgroundColor: note.color }} 
        />
      )}
      
      <header className="flex-none flex items-center justify-between p-4 border-b border-border bg-background/80 backdrop-blur z-10">
        <div className="flex items-center gap-2">
          <SidebarTrigger className="md:hidden" />
          <Button variant="ghost" size="icon" onClick={() => setLocation("/")} className="shrink-0">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="text-sm text-muted-foreground hidden sm:block">
            {note.isDeleted ? "Trash" : note.isArchived ? "Archived" : "Notes"} / {note.title || "Untitled"}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground mr-2 hidden sm:block">
            {updateNote.isPending ? "Saving..." : "Saved"}
          </span>
          <ColorPicker noteId={note.id} currentColor={note.color} />
          <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10" onClick={handleDelete}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Editor Area */}
        <div className="flex-1 flex flex-col overflow-y-auto relative z-10 px-4 md:px-12 lg:px-24 py-8">
          <input
            type="text"
            placeholder="Note Title"
            className="w-full bg-transparent text-4xl md:text-5xl font-bold tracking-tight border-none outline-none focus:ring-0 placeholder:text-muted mb-8"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          
          <div className="flex-1 flex flex-col">
            <Textarea
              placeholder="Start typing..."
              className="flex-1 resize-none border-none outline-none focus-visible:ring-0 bg-transparent text-lg leading-relaxed placeholder:text-muted shadow-none p-0"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </div>
        </div>

        {/* AI Sidebar */}
        <div className="w-full md:w-80 border-t md:border-t-0 md:border-l border-border bg-card/50 flex flex-col z-10 overflow-y-auto">
          <div className="p-4 border-b border-border">
            <h3 className="font-semibold flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" /> Intelligence
            </h3>
          </div>
          
          <div className="p-4 space-y-6">
            {/* Tags Section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-1.5">
                  <TagIcon className="h-3.5 w-3.5" /> Tags
                </h4>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="h-7 text-xs gap-1"
                  onClick={handleAutoTag}
                  disabled={autoTag.isPending || !content.trim()}
                >
                  {autoTag.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3 text-primary" />}
                  Auto-tag
                </Button>
              </div>
              
              <div className="flex flex-wrap gap-2">
                {note.tags && note.tags.map((tag) => (
                  <span 
                    key={tag.id}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-secondary text-secondary-foreground border border-border group"
                  >
                    {tag.isAI && <Sparkles className="h-3 w-3 text-primary" />}
                    {tag.name}
                    <button 
                      className="ml-1 opacity-50 hover:opacity-100"
                      onClick={() => {
                        removeTag.mutate(
                          { id: noteId, tagId: tag.id },
                          { onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/notes", noteId] }) }
                        )
                      }}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                {(!note.tags || note.tags.length === 0) && (
                  <span className="text-xs text-muted-foreground italic">No tags yet</span>
                )}
              </div>
            </div>

            <div className="w-full h-px bg-border/50" />

            {/* Summary Section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-1.5">
                  <List className="h-3.5 w-3.5" /> Summary
                </h4>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="h-7 text-xs gap-1"
                  onClick={handleSummarize}
                  disabled={summarize.isPending || !content.trim()}
                >
                  {summarize.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3 text-primary" />}
                  Summarize
                </Button>
              </div>
              
              {summaryData ? (
                <div className="space-y-4 text-sm animate-in fade-in slide-in-from-top-4">
                  <p className="text-foreground leading-relaxed">{summaryData.summary}</p>
                  {summaryData.bulletPoints && summaryData.bulletPoints.length > 0 && (
                    <ul className="space-y-2">
                      {summaryData.bulletPoints.map((point: string, i: number) => (
                        <li key={i} className="flex gap-2 text-muted-foreground">
                          <span className="text-primary mt-1">•</span>
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : (
                <div className="text-xs text-muted-foreground italic bg-muted/30 p-3 rounded-lg border border-border/50 text-center">
                  Summarize your note to extract key points and action items automatically.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
