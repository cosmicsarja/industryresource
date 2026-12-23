/**
 * Machine capability options derived from real Belagavi vendor `machine_list` records.
 */
export const MACHINE_CAPABILITY_OPTIONS: { value: string; label: string }[] = [
  { value: "CNC", label: "CNC (Turning / Machining)" },
  { value: "VMC", label: "VMC / HMC Machine" },
  { value: "Lathe", label: "Lathe Machine" },
  { value: "Milling", label: "Milling Machine" },
  { value: "Drilling", label: "Drilling / Radial Drilling" },
  { value: "Grinding", label: "Grinding / Honing" },
  { value: "Laser", label: "Laser / Plasma Cutting" },
  { value: "Welding", label: "Welding (ARC / MIG / TIG)" },
  { value: "Fabrication", label: "Fabrication / Heavy Fab" },
  { value: "Hydraulic", label: "Hydraulic Repair / Cylinders" },
  { value: "Tool", label: "Tool & Die / Tooling" },
  { value: "Motor", label: "Motor Rewinding / Testing" },
  { value: "Casting", label: "Iron Castings / Pattern Work" },
  { value: "Slotting", label: "Slotting / Punching" },
];

export function vendorMatchesCapability(machineList: unknown, capabilityQuery: string): boolean {
  if (!capabilityQuery.trim()) return true;
  if (!Array.isArray(machineList) || machineList.length === 0) return false;
  const q = capabilityQuery.trim().toLowerCase();
  return machineList.some((item) => {
    if (!item || typeof item !== "object") return false;
    const name = typeof (item as { name?: unknown }).name === "string" ? (item as { name: string }).name : "";
    const brand = typeof (item as { brand?: unknown }).brand === "string" ? (item as { brand: string }).brand : "";
    return name.toLowerCase().includes(q) || brand.toLowerCase().includes(q);
  });
}

/**
 * Transparently explains why a vendor matched a buyer's requirement.
 * Uses only real fields present on both records.
 */
export function computeMatchReasons(
  req: {
    title?: string | null;
    description?: string | null;
    category_id?: string | null;
    zone_preference?: string | null;
  },
  vendor: {
    category_id?: string | null;
    zone?: string | null;
    is_verified?: boolean;
    machine_list?: unknown;
  },
): string[] {
  const reasons: string[] = [];
  if (req.category_id && vendor.category_id && req.category_id === vendor.category_id) {
    reasons.push("Matches category");
  }
  if (req.zone_preference && vendor.zone && req.zone_preference === vendor.zone) {
    reasons.push(`Same zone: ${vendor.zone}`);
  }
  if (Array.isArray(vendor.machine_list)) {
    const reqText = `${req.title ?? ""} ${req.description ?? ""}`.toLowerCase();
    for (const item of vendor.machine_list) {
      const mName =
        item && typeof item === "object" && typeof (item as { name?: unknown }).name === "string"
          ? (item as { name: string }).name.trim()
          : "";
      if (mName.length >= 3 && reqText.includes(mName.toLowerCase())) {
        reasons.push(`Machine match: ${mName}`);
        break;
      }
    }
  }
  if (vendor.is_verified) {
    reasons.push("Verified workshop");
  }
  return reasons;
}
