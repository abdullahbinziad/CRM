import { notFound } from "next/navigation";
import { setBrandArchived, updateBrand } from "@/actions/brands";
import { SubmitButton } from "@/components/client-bits";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { listBrands } from "@/lib/brand";
import { BrandForm } from "../BrandForm";

export default async function BrandPage({ params }: PageProps<"/brands/[id]">) {
  const { id } = await params;
  const [me, brands] = await Promise.all([requireUser(), listBrands(true)]);
  const brand = brands.find((b) => b.id === id);
  if (!brand) notFound();
  const isAdmin = me.role === "ADMIN";
  return (
    <>
      <PageHeader
        title={brand.name}
        subtitle={isAdmin ? "Brand settings" : "Only admins can change brand settings."}
        actions={
          isAdmin && (
            <form action={setBrandArchived.bind(null, brand.id, !brand.archived)}>
              <SubmitButton className={brand.archived ? "btn-secondary" : "btn-danger"} confirm={brand.archived ? undefined : "Archive this brand? Its data stays, but it disappears from the brand switcher."}>
                {brand.archived ? "Restore brand" : "Archive brand"}
              </SubmitButton>
            </form>
          )
        }
      />
      <BrandForm action={updateBrand.bind(null, brand.id)} brand={brand} disabled={!isAdmin} />
    </>
  );
}
