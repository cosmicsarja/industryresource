import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  X,
  Factory,
  Cog,
  MapPin,
  Layers,
  ClipboardList,
  Clock,
  Tag,
  ArrowUpRight,
  Loader2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { compatibleSupabase } from "@/integrations/supabase/client-compat";
import { MACHINE_CAPABILITY_OPTIONS } from "@/lib/matching";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const RECENT_KEY = "ir_recent_searches_v1";
const MAX_RECENT = 5;

export interface SearchCategory {
  id: string;
  name: string;
  name_kn?: string | null;
  slug: string;
}

interface SuggestionItem {
  id: string;
  group: string;
  label: string;
  sublabel?: string;
  icon: "workshop" | "category" | "machine" | "zone" | "materials" | "requirements" | "recent";
  onSelect: () => void;
  recentTerm?: string;
}

function readRecent(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string" && x.trim().length > 0).slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
}

export function saveRecentSearch(term: string) {
  const clean = term.trim();
  if (!clean || typeof window === "undefined") return;
  try {
    const existing = readRecent().filter((t) => t.toLowerCase() !== clean.toLowerCase());
    window.localStorage.setItem(RECENT_KEY, JSON.stringify([clean, ...existing].slice(0, MAX_RECENT)));
  } catch {
    // ignore storage errors
  }
}

export function SmartSearchInput({
  value,
  onChange,
  onSubmitKeyword,
  onPickSuggestion,
  categories,
  zones,
  scope = "workshops",
  placeholder,
  ariaLabel = "Search workshops, machines or zones",
  inputClassName,
  showShortcutHint = false,
  enableGlobalSlash = false,
  id,
}: {
  value: string;
  onChange: (next: string) => void;
  onSubmitKeyword: (term: string) => void;
  onPickSuggestion?: () => void;
  categories: SearchCategory[];
  zones: string[];
  scope?: "workshops" | "machines" | "materials" | "requirements";
  placeholder?: string;
  ariaLabel?: string;
  inputClassName?: string;
  showShortcutHint?: boolean;
  enableGlobalSlash?: boolean;
  id?: string;
}) {
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const listId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [debounced, setDebounced] = useState(value.trim());
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    setRecent(readRecent());
  }, [open]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value.trim()), 180);
    return () => window.clearTimeout(timer);
  }, [value]);

  // Close on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // Optional `/` shortcut to focus search from anywhere on desktop
  useEffect(() => {
    if (!enableGlobalSlash) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      inputRef.current?.focus();
      setOpen(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enableGlobalSlash]);

  const queryTerm = debounced;
  const shouldFetchLive = open && queryTerm.length >= 2 && scope === "workshops";

  const { data: liveVendors = [], isFetching: fetchingVendors } = useQuery({
    queryKey: ["smart-search-vendors", queryTerm],
    enabled: shouldFetchLive,
    staleTime: 60 * 1000,
    queryFn: async () => {
      const safe = queryTerm.replace(/[,%()]/g, "").trim();
      if (!safe) return [];
      const [textRes, capRes] = await Promise.all([
        supabase
          .from("vendors")
          .select("id,slug,business_name,zone,category:categories(name)")
          .eq("is_active", true)
          .or(`business_name.ilike.%${safe}%,description.ilike.%${safe}%`)
          .order("is_featured", { ascending: false })
          .order("business_name")
          .limit(5),
        compatibleSupabase.rpc("search_vendors_by_capability", {
          capability_query: safe,
          filter_category: null,
          filter_zone: null,
          min_machine_qty: null,
        }),
      ]);

      const seen = new Set<string>();
      const merged: { id: string; slug: string; business_name: string; zone: string | null; meta: string }[] = [];

      for (const v of textRes.data ?? []) {
        if (seen.has(v.id)) continue;
        seen.add(v.id);
        const cat = (v.category as { name?: string } | null)?.name;
        merged.push({
          id: v.id,
          slug: v.slug,
          business_name: v.business_name,
          zone: v.zone,
          meta: [cat, v.zone].filter(Boolean).join(" · "),
        });
      }

      for (const v of capRes.data ?? []) {
        if (merged.length >= 6 || seen.has(v.id)) continue;
        seen.add(v.id);
        merged.push({
          id: v.id,
          slug: v.slug,
          business_name: v.business_name,
          zone: v.zone,
          meta: [v.zone, `Has "${safe}"`].filter(Boolean).join(" · "),
        });
      }

      return merged;
    },
  });

  const finishPick = () => {
    setOpen(false);
    setActiveIndex(-1);
    onPickSuggestion?.();
  };

  const removeRecent = (term: string) => {
    const next = recent.filter((t) => t !== term);
    setRecent(next);
    try {
      window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const clearRecent = () => {
    setRecent([]);
    try {
      window.localStorage.removeItem(RECENT_KEY);
    } catch {
      // ignore
    }
  };

  const suggestions = useMemo<SuggestionItem[]>(() => {
    const q = value.trim().toLowerCase();
    const items: SuggestionItem[] = [];

    if (!q) {
      for (const term of recent) {
        items.push({
          id: `recent-${term}`,
          group: "Recent searches",
          label: term,
          icon: "recent",
          recentTerm: term,
          onSelect: () => {
            onChange(term);
            saveRecentSearch(term);
            finishPick();
            onSubmitKeyword(term);
          },
        });
      }
      for (const cap of MACHINE_CAPABILITY_OPTIONS.slice(0, 6)) {
        items.push({
          id: `quick-cap-${cap.value}`,
          group: "Popular capabilities",
          label: cap.label,
          sublabel: "Filter workshops by machine",
          icon: "machine",
          onSelect: () => {
            saveRecentSearch(cap.value);
            finishPick();
            navigate({ to: "/browse", search: { machine: cap.value } as never });
          },
        });
      }
      return items;
    }

    // 1. Live workshop matches (name, description, or machine capability)
    if (scope === "workshops") {
      for (const v of liveVendors) {
        items.push({
          id: `vendor-${v.id}`,
          group: "Workshops",
          label: v.business_name,
          sublabel: v.meta || "Belagavi workshop",
          icon: "workshop",
          onSelect: () => {
            saveRecentSearch(v.business_name);
            finishPick();
            navigate({ to: "/vendor/$slug", params: { slug: v.slug } });
          },
        });
      }
    }

    // 2. Machine capability options
    const capMatches = MACHINE_CAPABILITY_OPTIONS.filter(
      (m) => m.value.toLowerCase().includes(q) || m.label.toLowerCase().includes(q),
    ).slice(0, 4);
    for (const m of capMatches) {
      items.push({
        id: `cap-${m.value}`,
        group: "Machine capabilities",
        label: m.label,
        sublabel: "Find workshops with this machine",
        icon: "machine",
        onSelect: () => {
          saveRecentSearch(m.value);
          finishPick();
          navigate({ to: "/browse", search: { machine: m.value } as never });
        },
      });
    }

    // 3. Matching categories
    const catMatches = categories
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.slug.toLowerCase().includes(q) ||
          (c.name_kn && c.name_kn.toLowerCase().includes(q)),
      )
      .slice(0, 4);
    for (const c of catMatches) {
      const displayName = lang === "kn" && c.name_kn ? c.name_kn : c.name;
      items.push({
        id: `cat-${c.id}`,
        group: "Categories",
        label: displayName,
        sublabel: "Browse category",
        icon: "category",
        onSelect: () => {
          saveRecentSearch(displayName);
          finishPick();
          navigate({ to: "/browse", search: { category: c.slug } as never });
        },
      });
    }

    // 4. Matching industrial zones
    const zoneMatches = zones
      .filter((z) => z !== "Other" && z.toLowerCase().includes(q))
      .slice(0, 3);
    for (const z of zoneMatches) {
      items.push({
        id: `zone-${z}`,
        group: "Industrial zones",
        label: z,
        sublabel: "Workshops in this area",
        icon: "zone",
        onSelect: () => {
          saveRecentSearch(z);
          finishPick();
          navigate({ to: "/browse", search: { zone: z } as never });
        },
      });
    }

    // 5. Cross-marketplace search shortcuts
    const cleanQ = value.trim();
    if (scope !== "machines") {
      items.push({
        id: "shortcut-machines",
        group: "Search across marketplace",
        label: `Search machines for "${cleanQ}"`,
        icon: "machine",
        onSelect: () => {
          saveRecentSearch(cleanQ);
          finishPick();
          navigate({ to: "/machines", search: { q: cleanQ } as never });
        },
      });
    }
    if (scope !== "materials") {
      items.push({
        id: "shortcut-materials",
        group: "Search across marketplace",
        label: `Search materials & spares for "${cleanQ}"`,
        icon: "materials",
        onSelect: () => {
          saveRecentSearch(cleanQ);
          finishPick();
          navigate({ to: "/materials", search: { q: cleanQ } as never });
        },
      });
    }
    if (scope !== "requirements") {
      items.push({
        id: "shortcut-reqs",
        group: "Search across marketplace",
        label: `Search open requirements for "${cleanQ}"`,
        icon: "requirements",
        onSelect: () => {
          saveRecentSearch(cleanQ);
          finishPick();
          navigate({ to: "/requirements", search: { q: cleanQ } as never });
        },
      });
    }

    return items;
  }, [value, recent, scope, liveVendors, categories, zones, lang, navigate]);

  // Group suggestions while keeping flat index for keyboard nav
  const grouped = useMemo(() => {
    const map = new Map<string, { item: SuggestionItem; index: number }[]>();
    suggestions.forEach((item, index) => {
      const arr = map.get(item.group) ?? [];
      arr.push({ item, index });
      map.set(item.group, arr);
    });
    return Array.from(map.entries());
  }, [suggestions]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) setOpen(true);
      setActiveIndex((i) => (suggestions.length === 0 ? -1 : (i + 1) % suggestions.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) setOpen(true);
      setActiveIndex((i) => (suggestions.length === 0 ? -1 : (i <= 0 ? suggestions.length - 1 : i - 1)));
    } else if (e.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
    } else if (e.key === "Enter" && open && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault();
      suggestions[activeIndex].onSelect();
    } else if (e.key === "Enter") {
      if (value.trim()) saveRecentSearch(value);
      setOpen(false);
      setActiveIndex(-1);
    }
  };

  const renderIcon = (icon: SuggestionItem["icon"]) => {
    const cls = "h-4 w-4 shrink-0 text-primary";
    switch (icon) {
      case "workshop":
        return <Factory className={cls} strokeWidth={1.75} aria-hidden="true" />;
      case "category":
        return <Tag className={cls} strokeWidth={1.75} aria-hidden="true" />;
      case "machine":
        return <Cog className={cls} strokeWidth={1.75} aria-hidden="true" />;
      case "zone":
        return <MapPin className={cls} strokeWidth={1.75} aria-hidden="true" />;
      case "materials":
        return <Layers className={cls} strokeWidth={1.75} aria-hidden="true" />;
      case "requirements":
        return <ClipboardList className="h-4 w-4 shrink-0 text-action" strokeWidth={1.75} aria-hidden="true" />;
      case "recent":
        return <Clock className="h-4 w-4 shrink-0 text-muted-text" strokeWidth={1.75} aria-hidden="true" />;
    }
  };

  return (
    <div ref={containerRef} className="relative min-w-0 flex-1">
      <div className="relative flex h-full items-center">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          id={id}
          type="text"
          inputMode="search"
          autoComplete="off"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeIndex >= 0 && suggestions[activeIndex] ? `${listId}-${activeIndex}` : undefined}
          aria-label={ariaLabel}
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
            setActiveIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={cn(
            "w-full min-w-0 bg-surface pl-9 pr-9 text-ink placeholder:text-muted-text focus:outline-none",
            showShortcutHint && !value && "xl:pr-12",
            inputClassName,
          )}
        />

        {fetchingVendors && value.trim().length >= 2 ? (
          <Loader2
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-text"
            aria-hidden="true"
          />
        ) : value ? (
          <button
            type="button"
            onClick={() => {
              onChange("");
              setActiveIndex(-1);
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="absolute right-1.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-[4px] text-muted-text hover:bg-muted hover:text-ink cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : showShortcutHint ? (
          <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 items-center rounded-[4px] border border-border bg-page px-1.5 py-0.5 font-sans text-[12px] font-medium text-muted-text xl:inline-flex">
            /
          </kbd>
        ) : null}
      </div>

      {open && suggestions.length > 0 && (
        <div
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 max-h-[min(70vh,420px)] overflow-y-auto rounded-[6px] border border-border bg-surface text-ink ir-overlay-shadow"
        >
          {grouped.map(([groupName, rows]) => (
            <div key={groupName} className="border-t border-border first:border-t-0">
              <div className="flex items-center justify-between bg-page px-3 py-1.5">
                <span className="text-[12px] font-semibold text-muted-text">{groupName}</span>
                {groupName === "Recent searches" && (
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={clearRecent}
                    className="text-[12px] font-medium text-link hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              <ul>
                {rows.map(({ item, index }) => {
                  const active = index === activeIndex;
                  return (
                    <li
                      key={item.id}
                      id={`${listId}-${index}`}
                      role="option"
                      aria-selected={active}
                      className={cn(
                        "flex items-center justify-between gap-2 px-3 py-2.5 text-sm transition-colors cursor-pointer",
                        active ? "bg-page text-primary" : "hover:bg-page",
                      )}
                      onMouseEnter={() => setActiveIndex(index)}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        item.onSelect();
                      }}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        {renderIcon(item.icon)}
                        <div className="min-w-0">
                          <div className={cn("truncate font-medium", active ? "text-primary" : "text-ink")}>
                            {item.label}
                          </div>
                          {item.sublabel && (
                            <div className="truncate text-[12px] text-muted-text">{item.sublabel}</div>
                          )}
                        </div>
                      </div>
                      {item.recentTerm ? (
                        <button
                          type="button"
                          aria-label={`Remove ${item.recentTerm}`}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            removeRecent(item.recentTerm!);
                          }}
                          className="grid h-7 w-7 shrink-0 place-items-center rounded-[4px] text-muted-text hover:bg-secondary hover:text-ink"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : (
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-text" aria-hidden="true" />
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
