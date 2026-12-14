import { Field } from "@/components/ui";

/** Brand picker for create forms. Locked (shown, not editable) when `locked` is set. */
export function BrandField({
  brands,
  defaultId,
  locked,
}: {
  brands: { id: string; name: string }[];
  defaultId: string;
  locked?: boolean;
}) {
  if (locked) {
    const b = brands.find((x) => x.id === defaultId);
    return (
      <Field label="Brand">
        <input type="hidden" name="brandId" value={defaultId} />
        <div className="input bg-zinc-50 text-zinc-600">{b?.name ?? "—"}</div>
      </Field>
    );
  }
  return (
    <Field label="Brand">
      <select name="brandId" className="input" defaultValue={defaultId}>
        {brands.map((b) => (
          <option key={b.id} value={b.id}>{b.name}</option>
        ))}
      </select>
    </Field>
  );
}
