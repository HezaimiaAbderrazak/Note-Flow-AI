import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Palette } from "lucide-react";
import { useUpdateNoteColor, getListNotesQueryKey, getGetNoteQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const PRESET_COLORS = [
  { name: "Default", value: "" },
  { name: "Slate", value: "#64748b" },
  { name: "Purple", value: "#a855f7" },
  { name: "Blue", value: "#3b82f6" },
  { name: "Teal", value: "#14b8a6" },
  { name: "Green", value: "#22c55e" },
  { name: "Yellow", value: "#eab308" },
  { name: "Orange", value: "#f97316" },
  { name: "Pink", value: "#ec4899" },
  { name: "Indigo", value: "#6366f1" }
];

interface ColorPickerProps {
  noteId: number;
  currentColor?: string | null;
  className?: string;
  trigger?: React.ReactNode;
}

export function ColorPicker({ noteId, currentColor, className, trigger }: ColorPickerProps) {
  const queryClient = useQueryClient();
  const updateColor = useUpdateNoteColor();

  const handleColorSelect = (color: string) => {
    updateColor.mutate(
      { id: noteId, data: { color } },
      {
        onSuccess: (updatedNote) => {
          // Update list cache
          queryClient.setQueriesData({ queryKey: getListNotesQueryKey() }, (oldData: any) => {
            if (!oldData) return oldData;
            return oldData.map((note: any) => 
              note.id === noteId ? { ...note, color: updatedNote.color } : note
            );
          });
          // Update detail cache
          queryClient.setQueryData(getGetNoteQueryKey(noteId), (oldData: any) => {
            if (!oldData) return oldData;
            return { ...oldData, color: updatedNote.color };
          });
        }
      }
    );
  };

  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            {trigger || (
              <Button 
                variant="ghost" 
                size="icon" 
                className={`h-8 w-8 rounded-full text-muted-foreground hover:text-foreground ${className}`}
              >
                <Palette className="h-4 w-4" />
                <span className="sr-only">Change color</span>
              </Button>
            )}
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>Change color</TooltipContent>
      </Tooltip>
      <PopoverContent className="w-64 p-3" align="start">
        <div className="grid grid-cols-5 gap-2">
          {PRESET_COLORS.map((color) => (
            <button
              key={color.name}
              title={color.name}
              className={`w-8 h-8 rounded-full border-2 transition-all ${
                currentColor === color.value || (!currentColor && !color.value)
                  ? "border-primary scale-110"
                  : "border-transparent hover:scale-110"
              }`}
              style={{
                backgroundColor: color.value || "var(--card)",
                ...(color.value ? {} : { border: "1px solid var(--border)" })
              }}
              onClick={() => handleColorSelect(color.value)}
            />
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
