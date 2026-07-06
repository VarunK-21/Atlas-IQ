import { Button } from "./Button";
import { Input } from "./Input";

type RenameDialogProps = {
  open: boolean;
  title: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onClose: () => void;
  onSubmit: () => void | Promise<void>;
  submitLabel?: string;
};

export function RenameDialog({
  open,
  title,
  label,
  value,
  onChange,
  onClose,
  onSubmit,
  submitLabel = "Save",
}: RenameDialogProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="glass-panel w-full max-w-md rounded-3xl p-6">
        <p className="font-display text-xl font-semibold text-primary">{title}</p>
        <form
          className="mt-4 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void onSubmit();
          }}
        >
          <label className="block space-y-2">
            <span className="text-sm text-primary-muted/60">{label}</span>
            <Input
              autoFocus
              onChange={(event) => onChange(event.target.value)}
              value={value}
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button onClick={onClose} type="button" variant="ghost">
              Cancel
            </Button>
            <Button disabled={!value.trim()} type="submit">
              {submitLabel}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
