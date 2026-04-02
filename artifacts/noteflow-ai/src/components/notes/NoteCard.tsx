import React from "react";
import { Link } from "wouter";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { Pin, Archive, Trash2, RotateCcw, Sparkles } from "lucide-react";
import { Note } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ColorPicker } from "./ColorPicker";
import {
  usePinNote,
  useArchiveNote,
  useTrashNote,
  useRestoreNote,
  useDeleteNote,
  getListNotesQueryKey,
  getGetNoteStatsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

interface NoteCardProps {
  note: Note;
  index: number;
}

export function NoteCard({ note, index }: NoteCardProps) {
  const queryClient = useQueryClient();
  const isDeleted = note.isDeleted;
  const isArchived = note.isArchived;

  // Mutations
  const pinNote = usePinNote();
  const archiveNote = useArchiveNote();
  const trashNote = useTrashNote();
  const restoreNote = useRestoreNote();
  const deleteNote = useDeleteNote();

  const invalidateQueries = () => {
    queryClient.invalidateQueries({ queryKey: getListNotesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetNoteStatsQueryKey() });
  };

  const handleAction = (e: React.MouseEvent, action: any, params: any) => {
    e.preventDefault();
    e.stopPropagation();
    action.mutate(params, { onSuccess: invalidateQueries });
  };

  // Truncate content for preview
  const truncatedContent = note.content && note.content.length > 200 
    ? note.content.substring(0, 200) + "..." 
    : note.content;

  // Style logic based on note color
  const cardStyle = note.color ? {
    backgroundColor: `${note.color}15`, // 15% opacity for background
    borderColor: `${note.color}40`,
    borderLeftColor: note.color,
    borderLeftWidth: "4px"
  } : {
    borderLeftWidth: "4px",
    borderLeftColor: "transparent"
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className="mb-4 break-inside-avoid"
    >
      <Link href={`/note/${note.id}`} className="block">
        <div 
          className="group relative flex flex-col rounded-xl border bg-card text-card-foreground shadow-sm transition-all hover:shadow-md hover:-translate-y-1 overflow-hidden"
          style={cardStyle}
        >
          {note.color && !isDeleted && (
            <div 
              className="absolute left-0 top-0 bottom-0 w-1 bg-opacity-100" 
              style={{ backgroundColor: note.color }} 
            />
          )}
          
          <div className="p-5 flex flex-col gap-2">
            <div className="flex justify-between items-start gap-2">
              <h3 className={`font-semibold text-lg leading-tight tracking-tight ${!note.title ? 'text-muted-foreground italic' : ''}`}>
                {note.title || "Untitled"}
              </h3>
              
              {/* Pin indicator always visible if pinned */}
              {note.isPinned && !isDeleted && !isArchived && (
                <Pin className="h-4 w-4 text-primary fill-primary shrink-0 opacity-80" />
              )}
            </div>

            {truncatedContent && (
              <p className="text-sm text-muted-foreground whitespace-pre-wrap line-clamp-6">
                {truncatedContent}
              </p>
            )}

            {/* Tags */}
            {note.tags && note.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {note.tags.map((tag) => (
                  <span 
                    key={tag.id}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-secondary text-secondary-foreground border border-border/50"
                  >
                    {tag.isAI && <Sparkles className="h-3 w-3 text-primary" />}
                    {tag.name}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="px-5 pb-4 pt-0 mt-auto flex items-center justify-between text-xs text-muted-foreground">
            <span>{format(new Date(note.updatedAt), "MMM d, yyyy")}</span>
            
            {/* Hover Actions */}
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              {isDeleted ? (
                <>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-7 w-7 rounded-full text-muted-foreground hover:text-primary hover:bg-primary/10"
                        onClick={(e) => handleAction(e, restoreNote, { id: note.id })}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Restore</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-7 w-7 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        onClick={(e) => handleAction(e, deleteNote, { id: note.id })}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Delete forever</TooltipContent>
                  </Tooltip>
                </>
              ) : (
                <>
                  <div onClick={(e) => e.preventDefault()}>
                    <ColorPicker 
                      noteId={note.id} 
                      currentColor={note.color} 
                      className="h-7 w-7 hover:bg-secondary/80" 
                    />
                  </div>
                  
                  {!isArchived && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-7 w-7 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary/80"
                          onClick={(e) => handleAction(e, pinNote, { id: note.id })}
                        >
                          <Pin className={`h-3.5 w-3.5 ${note.isPinned ? "fill-current" : ""}`} />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>{note.isPinned ? "Unpin" : "Pin"}</TooltipContent>
                    </Tooltip>
                  )}

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-7 w-7 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary/80"
                        onClick={(e) => handleAction(e, archiveNote, { id: note.id })}
                      >
                        <Archive className={`h-3.5 w-3.5 ${isArchived ? "fill-current" : ""}`} />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{isArchived ? "Unarchive" : "Archive"}</TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-7 w-7 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        onClick={(e) => handleAction(e, trashNote, { id: note.id })}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Trash</TooltipContent>
                  </Tooltip>
                </>
              )}
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
