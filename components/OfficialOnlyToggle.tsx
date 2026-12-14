export function OfficialOnlyToggle({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-muted select-none">
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} className="size-4.5 accent-accent" />
      Official stores only
    </label>
  )
}
