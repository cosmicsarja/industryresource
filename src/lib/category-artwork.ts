/**
 * Maps a vendor's category slug/name or listed machines to a local technical
 * trade illustration stored in `public/category-cards/*.svg`.
 *
 * Real vendor-uploaded photos ALWAYS take precedence over these illustrations.
 */
export function getCategoryArtwork(input: {
  categorySlug?: string | null;
  categoryName?: string | null;
  machineList?: unknown;
  description?: string | null;
}): { src: string; label: string } {
  const tokens: string[] = [];
  if (input.categorySlug) tokens.push(input.categorySlug);
  if (input.categoryName) tokens.push(input.categoryName);

  // Use machine_list names to give even sharper visual matching when a vendor's
  // category is broader (e.g. a Steel Cutting vendor doing Laser Cutting).
  if (Array.isArray(input.machineList)) {
    for (const item of input.machineList) {
      if (item && typeof item === "object" && typeof (item as { name?: unknown }).name === "string") {
        tokens.push((item as { name: string }).name);
      }
    }
  }
  if (input.description) tokens.push(input.description.slice(0, 120));

  const haystack = tokens.join(" ").toLowerCase();

  // Direct category slug first
  const slug = (input.categorySlug ?? "").toLowerCase();
  if (slug === "cnc-machining") return { src: "/category-cards/cnc-machining.svg", label: "CNC machining" };
  if (slug === "lathe-works") return { src: "/category-cards/lathe-works.svg", label: "Lathe works" };
  if (slug === "welding-fabrication")
    return { src: "/category-cards/welding-fabrication.svg", label: "Welding & fabrication" };
  if (slug === "hydraulic-repair")
    return { src: "/category-cards/hydraulic-repair.svg", label: "Hydraulic repair" };
  if (slug === "foundry-casting")
    return { src: "/category-cards/foundry-casting.svg", label: "Foundry & casting" };
  if (slug === "sheet-metal") return { src: "/category-cards/sheet-metal.svg", label: "Sheet metal" };
  if (slug === "powder-coating") return { src: "/category-cards/powder-coating.svg", label: "Powder coating" };
  if (slug === "tool-room") return { src: "/category-cards/tool-room.svg", label: "Tool room" };
  if (slug === "steel-cutting") return { src: "/category-cards/steel-cutting.svg", label: "Steel cutting" };
  if (slug === "motor-rewinding") return { src: "/category-cards/motor-rewinding.svg", label: "Motor rewinding" };
  if (slug === "spare-parts") return { src: "/category-cards/spare-parts.svg", label: "Spare parts supply" };
  if (slug === "gear-cutting") return { src: "/category-cards/gear-cutting.svg", label: "Gear cutting" };

  // Keyword match from category name / machine list
  if (haystack.includes("laser") || haystack.includes("plasma") || haystack.includes("steel cut"))
    return { src: "/category-cards/steel-cutting.svg", label: "Steel cutting" };
  if (haystack.includes("hydraul"))
    return { src: "/category-cards/hydraulic-repair.svg", label: "Hydraulic repair" };
  if (haystack.includes("foundry") || haystack.includes("casting") || haystack.includes("pattern"))
    return { src: "/category-cards/foundry-casting.svg", label: "Foundry & casting" };
  if (haystack.includes("powder coat"))
    return { src: "/category-cards/powder-coating.svg", label: "Powder coating" };
  if (haystack.includes("gear"))
    return { src: "/category-cards/gear-cutting.svg", label: "Gear cutting" };
  if (haystack.includes("rewind") || haystack.includes("motor"))
    return { src: "/category-cards/motor-rewinding.svg", label: "Motor rewinding" };
  if (haystack.includes("sheet metal") || haystack.includes("bending") || haystack.includes("press brake"))
    return { src: "/category-cards/sheet-metal.svg", label: "Sheet metal" };
  if (haystack.includes("tool") || haystack.includes("die") || haystack.includes("collet"))
    return { src: "/category-cards/tool-room.svg", label: "Tool room" };
  if (haystack.includes("weld") || haystack.includes("fabricat"))
    return { src: "/category-cards/welding-fabrication.svg", label: "Welding & fabrication" };
  if (haystack.includes("cnc") || haystack.includes("vmc") || haystack.includes("hmc"))
    return { src: "/category-cards/cnc-machining.svg", label: "CNC machining" };
  if (haystack.includes("lathe") || haystack.includes("turning"))
    return { src: "/category-cards/lathe-works.svg", label: "Lathe works" };
  if (haystack.includes("bearing") || haystack.includes("spare") || haystack.includes("hardware"))
    return { src: "/category-cards/spare-parts.svg", label: "Spare parts" };

  return { src: "/category-cards/default.svg", label: input.categoryName ?? "Industrial workshop" };
}
