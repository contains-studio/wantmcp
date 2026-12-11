import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Form, useFetcher } from "react-router";
import { MapCanvas, PlaceKindIcon } from "~/components/MapCanvas";
import { ChecklistBox, CheckedContext, type ItemWithEntries } from "~/components/ListView";
import { formatDate } from "~/lib/format";
import { listCountWords, type FormatInfo } from "~/lib/formats";
import {
  PLACE_ADDRESS_MAX,
  directionsUrl,
  formatDistance,
  haversineMeters,
  round6,
  toPlaceSpots,
  type PlaceSearchResult,
  type PlaceSpot,
} from "~/lib/places";
import type { Field, ListSummary } from "~/lib/types";

export interface MapViewProps {
  list: ListSummary & { fields?: Field[] };
  items: ItemWithEntries[];
  fi: FormatInfo;
  doneWord: string;
  isWriter: boolean;
  isDone: (item: ItemWithEntries) => boolean;
  viewerHandle?: string | null;
  preview?: boolean;
  thumbnail?: boolean;
  viewingArchived?: boolean;
  fixedDark?: boolean;
}

type FinderMode =
  | { kind: "add" }
  | { kind: "edit"; item: ItemWithEntries };

type IntentReply = { ok?: boolean; intent?: string; error?: string; itemId?: string };

export function MapView({
  list,
  items,
  fi,
  doneWord,
  isWriter,
  isDone,
  viewerHandle = null,
  preview = false,
  thumbnail = false,
  viewingArchived = false,
  fixedDark = false,
}: MapViewProps) {
  const canWrite = isWriter && !preview && !thumbnail && !viewingArchived;
  const shopping = fi.format === "shopping";
  const cw = listCountWords(list);
  const kindField = useMemo(
    () => (list.fields ?? []).find((f) => f.key.toLowerCase() === "kind" && f.type === "choice"),
    [list.fields],
  );

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [finderMode, setFinderMode] = useState<FinderMode | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [userLocationSeq, setUserLocationSeq] = useState(0);
  const [locationBusy, setLocationBusy] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number } | null>(null);
  const mapCenterRef = useRef<{ lat: number; lng: number } | null>(null);
  mapCenterRef.current = mapCenter;
  const [pickMode, setPickMode] = useState(false);
  const [pickedCoords, setPickedCoords] = useState<{ lat: number; lng: number } | null>(null);

  useEscapeTarget(!preview && !thumbnail);

  const spots = useMemo(
    () => toPlaceSpots(items, { listId: list.id, isDone, viewerHandle }),
    [items, list.id, isDone, viewerHandle],
  );

  const distanceOf = useCallback(
    (spot: PlaceSpot<ItemWithEntries>): number | null => {
      if (!userLocation || !spot.coords) return null;
      return haversineMeters(userLocation, spot.coords);
    },
    [userLocation],
  );

  const sortedMappedOpen = useMemo(() => {
    if (!userLocation) return spots.mappedOpen;
    return [...spots.mappedOpen].sort((a, b) => {
      const da = haversineMeters(userLocation, a.coords!);
      const db = haversineMeters(userLocation, b.coords!);
      return da - db;
    });
  }, [spots.mappedOpen, userLocation]);

  const selectedSpot = useMemo(
    () => (selectedId ? spots.allSpots.find((s) => s.id === selectedId) ?? null : null),
    [spots.allSpots, selectedId],
  );

  const requestUserLocation = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationError("Location isn't available in this browser.");
      return;
    }
    setLocationError(null);
    setLocationBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocationBusy(false);
        setUserLocation({ lat: round6(pos.coords.latitude), lng: round6(pos.coords.longitude) });
        setUserLocationSeq((s) => s + 1);
      },
      (err) => {
        setLocationBusy(false);
        setLocationError(
          err.code === err.PERMISSION_DENIED
            ? "Location access was turned off in your browser."
            : "Couldn't read your current location.",
        );
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  }, []);

  const openFinder = useCallback((mode: FinderMode) => {
    setFinderMode(mode);
    setPickMode(false);
    if (mode.kind === "edit" && mode.item.place?.lat != null && mode.item.place?.lng != null) {
      setPickedCoords({ lat: mode.item.place.lat, lng: mode.item.place.lng });
    } else {
      setPickedCoords(null);
    }
  }, []);

  const closeFinder = useCallback(() => {
    setFinderMode(null);
    setPickMode(false);
    setPickedCoords(null);
  }, []);

  const totalCount = spots.allSpots.length;
  const openTotal = spots.mappedOpen.length + spots.unmappedOpen.length;

  // Empty state: never load OpenFreeMap tiles until at least one spot or explicit pin-drop mode.
  if (totalCount === 0 && !preview && !thumbnail && !finderMode) {
    return (
      <section id="list-index" aria-label="Places" className="map-empty-wrap">
        {canWrite ? (
          <div className="map-empty-card">
            <div className="map-empty-badge" aria-hidden="true">
              <PlaceKindIcon kind="pin" />
            </div>
            <h2 className="map-empty-title">Where do you want to go?</h2>
            <p className="map-empty-copy">
              Search OpenStreetMap to pin cafes, restaurants, parks, and shops, or add a place by name first.
            </p>
            <div className="map-empty-actions">
              <button type="button" className="btn btn-want" onClick={() => openFinder({ kind: "add" })}>
                Find a place
              </button>
            </div>
            <noscript>
              <Form method="post" className="map-noscript-form mt-4 grid gap-2 text-left">
                <input type="hidden" name="intent" value="add-item" />
                <label className="field">
                  <span className="label">Place name</span>
                  <input name="text" required maxLength={500} placeholder="e.g. Ueno Park" className="input" />
                </label>
                <label className="field">
                  <span className="label">Address (optional)</span>
                  <input name="place_address" maxLength={PLACE_ADDRESS_MAX} placeholder="Address or neighborhood" className="input" />
                </label>
                <button type="submit" className="btn btn-want w-fit">
                  Add place
                </button>
              </Form>
            </noscript>
          </div>
        ) : (
          <p className="text-ink-3">{cw.empty ? `${cw.empty}.` : `No ${fi.items} yet.`}</p>
        )}
      </section>
    );
  }

  const showCanvas = spots.mappedAll.length > 0 || pickMode || preview || thumbnail;

  return (
    <section id="list-index" aria-label="Places map and list" className="map-layout-split">
      <div className="map-panel">
        <header className="map-panel-head">
          <div className="map-panel-counts">
            <h2 className="map-panel-title">
              {totalCount === 0
                ? "Add places"
                : spots.beenThere.length > 0
                  ? `${spots.beenThere.length} of ${totalCount} ${cw.done}`
                  : `${openTotal} ${openTotal === 1 ? cw.one : cw.many}`}
            </h2>
            {userLocation && <span className="map-sort-pill">Nearest first</span>}
          </div>
          {canWrite && (
            <button
              type="button"
              className={`btn btn-sm ${finderMode?.kind === "add" ? "btn-ghost" : "btn-want"}`}
              aria-expanded={finderMode !== null}
              onClick={() => (finderMode ? closeFinder() : openFinder({ kind: "add" }))}
            >
              {finderMode ? "Close finder" : "Find a place"}
            </button>
          )}
        </header>

        {canWrite && (
          <noscript>
            <Form method="post" className="map-noscript-form">
              <input type="hidden" name="intent" value="add-item" />
              <div className="grid gap-2">
                <input name="text" required maxLength={500} placeholder="Add a place name" aria-label="Place name" className="input" />
                <input name="place_address" maxLength={PLACE_ADDRESS_MAX} placeholder="Address (optional)" aria-label="Address" className="input" />
                <button type="submit" className="btn btn-want btn-sm w-fit">
                  Add place
                </button>
              </div>
            </Form>
          </noscript>
        )}

        {canWrite && finderMode && (
          <PlaceFinder
            key={finderMode.kind === "edit" ? finderMode.item.id : "add"}
            mode={finderMode}
            kindField={kindField}
            mapCenterRef={mapCenterRef}
            pickMode={pickMode}
            pickedCoords={pickedCoords}
            onTogglePickMode={() => setPickMode((p) => !p)}
            onClose={closeFinder}
            onSuccess={(itemId) => {
              closeFinder();
              if (itemId) setSelectedId(itemId);
            }}
          />
        )}

        {selectedSpot && !finderMode && (
          <SelectedPlaceCard
            spot={selectedSpot}
            distanceMeters={distanceOf(selectedSpot)}
            canWrite={canWrite}
            shopping={shopping}
            doneWord={doneWord}
            listFields={list.fields ?? []}
            onClose={() => setSelectedId(null)}
            onEditPlace={() => openFinder({ kind: "edit", item: selectedSpot.item })}
          />
        )}

        {sortedMappedOpen.length > 0 && (
          <div className="map-section">
            <ul className="map-list" aria-label={`Places ${cw.open}`}>
              {sortedMappedOpen.map((spot) => (
                <PlaceListRow
                  key={spot.id}
                  spot={spot}
                  selected={selectedId === spot.id}
                  canWrite={canWrite}
                  shopping={shopping}
                  doneWord={doneWord}
                  distanceMeters={distanceOf(spot)}
                  onSelect={() => setSelectedId(selectedId === spot.id ? null : spot.id)}
                />
              ))}
            </ul>
          </div>
        )}

        {spots.unmappedOpen.length > 0 && (
          <div className="map-section">
            <h3 className="map-section-h">Not on the map yet · {spots.unmappedOpen.length}</h3>
            <ul className="map-list" aria-label="Not on the map yet">
              {spots.unmappedOpen.map((spot) => (
                <li key={spot.id} className={`map-row is-unmapped${selectedId === spot.id ? " is-selected" : ""}`}>
                  <ChecklistBox
                    itemId={spot.id}
                    text={spot.item.text}
                    bought={false}
                    canWrite={canWrite}
                    shopping={shopping}
                    doneWord={doneWord}
                    waiting={spot.item.status === "waiting_on_owner"}
                  />
                  <button
                    type="button"
                    className="map-row-main"
                    aria-pressed={selectedId === spot.id}
                    onClick={() => setSelectedId(selectedId === spot.id ? null : spot.id)}
                  >
                    <span className="map-row-coin is-unmapped" aria-hidden="true">
                      <PlaceKindIcon kind={spot.kind} />
                    </span>
                    <span className="map-row-copy">
                      <span className="map-row-title">{spot.item.text}</span>
                      {spot.secondary ? (
                        <span className="map-row-sub">{spot.secondary}</span>
                      ) : (
                        <span className="map-row-sub">No location pinned</span>
                      )}
                    </span>
                  </button>
                  {canWrite && (
                    <button
                      type="button"
                      className="map-row-find btn-quiet"
                      onClick={() => openFinder({ kind: "edit", item: spot.item })}
                    >
                      Find
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {spots.beenThere.length > 0 && !preview && !thumbnail && (
          <details className="map-been-group" open={openTotal === 0}>
            <summary className="map-been-summary">
              <span>{cw.doneGroup} · {spots.beenThere.length}</span>
            </summary>
            <ul className="map-list mt-2" aria-label={cw.doneGroup}>
              {spots.beenThere.map((spot) => (
                <PlaceListRow
                  key={spot.id}
                  spot={spot}
                  selected={selectedId === spot.id}
                  canWrite={canWrite}
                  shopping={shopping}
                  doneWord={doneWord}
                  distanceMeters={distanceOf(spot)}
                  onSelect={() => setSelectedId(selectedId === spot.id ? null : spot.id)}
                />
              ))}
            </ul>
          </details>
        )}
      </div>

      {showCanvas && (
        <div className="map-stage">
          <MapCanvas
            spots={spots.mappedAll}
            selectedId={selectedId}
            onSelect={(id) => setSelectedId(id)}
            userLocation={userLocation}
            userLocationSeq={userLocationSeq}
            onRequestLocation={preview || thumbnail ? undefined : requestUserLocation}
            locationBusy={locationBusy}
            locationError={locationError}
            pickMode={pickMode}
            pickedCoords={pickedCoords}
            onPickCoords={(coords) => setPickedCoords(coords)}
            onCenterChange={(c) => setMapCenter(c)}
            preview={preview}
            thumbnail={thumbnail}
            fixedDark={fixedDark}
          />
        </div>
      )}
    </section>
  );
}

function PlaceListRow({
  spot,
  selected,
  canWrite,
  shopping,
  doneWord,
  distanceMeters,
  onSelect,
}: {
  spot: PlaceSpot<ItemWithEntries>;
  selected: boolean;
  canWrite: boolean;
  shopping: boolean;
  doneWord: string;
  distanceMeters: number | null;
  onSelect: () => void;
}) {
  return (
    <li className={`map-row${spot.done ? " is-done" : ""}${selected ? " is-selected" : ""}`}>
      <ChecklistBox
        itemId={spot.id}
        text={spot.item.text}
        bought={spot.done}
        canWrite={canWrite}
        shopping={shopping}
        doneWord={doneWord}
        waiting={spot.item.status === "waiting_on_owner"}
      />
      <button type="button" className="map-row-main" aria-pressed={selected} onClick={onSelect}>
        {spot.done && spot.coverPhoto ? (
          <img src={spot.coverPhoto.url} alt="" className="map-row-photo" loading="lazy" decoding="async" />
        ) : (
          <span className={`map-row-coin${spot.done ? " is-done" : ""}`} aria-hidden="true">
            {spot.done ? "✓" : <PlaceKindIcon kind={spot.kind} />}
          </span>
        )}
        <span className="map-row-copy">
          <span className="map-row-title">{spot.item.text}</span>
          {(spot.secondary || spot.kindLabel || distanceMeters !== null) && (
            <span className="map-row-sub">
              {spot.kindLabel && <span className="map-row-kind">{spot.kindLabel}</span>}
              {spot.secondary && <span>{spot.secondary}</span>}
              {distanceMeters !== null && <span className="map-row-dist">{formatDistance(distanceMeters)}</span>}
            </span>
          )}
        </span>
      </button>
    </li>
  );
}

function SelectedPlaceCard({
  spot,
  distanceMeters,
  canWrite,
  shopping,
  doneWord,
  listFields,
  onClose,
  onEditPlace,
}: {
  spot: PlaceSpot<ItemWithEntries>;
  distanceMeters: number | null;
  canWrite: boolean;
  shopping: boolean;
  doneWord: string;
  listFields: Field[];
  onClose: () => void;
  onEditPlace: () => void;
}) {
  const statusFetcher = useFetcher<IntentReply>();
  const setJustChecked = useContext(CheckedContext);
  const busy = statusFetcher.state !== "idle";
  const dir = directionsUrl(spot.place);
  const placeName =
    spot.place?.name && spot.place.name.trim().toLowerCase() !== spot.item.text.trim().toLowerCase()
      ? spot.place.name.trim()
      : null;

  const extraFields = useMemo(() => {
    const out: Array<{ key: string; label: string; value: string; isLink?: boolean }> = [];
    const values = spot.item.fields ?? {};
    for (const f of listFields) {
      if (f.key.toLowerCase() === "kind") continue;
      const val = values[f.key];
      if (val === undefined || val === null || val === "") continue;
      const label = f.key.replace(/_/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());
      if (f.type === "link" && typeof val === "string" && /^https:\/\//i.test(val)) {
        out.push({ key: f.key, label, value: val, isLink: true });
      } else if (f.type === "date" && typeof val === "string") {
        out.push({ key: f.key, label, value: formatDate(val) });
      } else {
        out.push({ key: f.key, label, value: String(val) });
      }
    }
    return out;
  }, [listFields, spot.item.fields]);

  return (
    <article className="map-place-card" aria-label={`Selected place: ${spot.item.text}`}>
      <div className="map-card-head">
        <div className="map-card-heading">
          {(spot.kindLabel || spot.done || distanceMeters !== null) && (
            <div className="map-card-badges">
              {spot.kindLabel && <span className="chip">{spot.kindLabel}</span>}
              {spot.done && <span className="map-card-done-pill">{doneWord === "been there" ? "Been there" : "Done"}</span>}
              {distanceMeters !== null && <span className="map-card-dist">{formatDistance(distanceMeters)}</span>}
            </div>
          )}
          <h3 className="map-card-title">{spot.item.text}</h3>
        </div>
        <button type="button" className="btn-icon map-card-close" aria-label="Close place card" onClick={onClose}>
          ✕
        </button>
      </div>

      {placeName && <p className="map-card-place-name">{placeName}</p>}
      {spot.place?.address && <p className="map-card-addr">{spot.place.address}</p>}
      {spot.item.details && <p className="map-card-details">{spot.item.details}</p>}

      {extraFields.length > 0 && (
        <dl className="map-card-fields">
          {extraFields.map((f) => (
            <div key={f.key} className="map-card-field">
              <dt>{f.label}</dt>
              <dd>
                {f.isLink ? (
                  <a href={f.value} target="_blank" rel="noopener noreferrer" className="link">
                    Open link
                  </a>
                ) : (
                  f.value
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {spot.photos.length > 0 && (
        <div className="map-card-photos">
          {spot.photos.slice(0, 4).map((p) => (
            <a key={p.id} href={`#${spot.id}`} className="map-card-photo-link" title="View in details">
              <img src={p.url} alt={p.alt} loading="lazy" decoding="async" />
            </a>
          ))}
        </div>
      )}

      {statusFetcher.data?.error && (
        <p className="form-error" role="alert">
          {statusFetcher.data.error}
        </p>
      )}

      <div className="map-card-actions">
        {canWrite && (
          <statusFetcher.Form
            method="post"
            onSubmit={() => setJustChecked?.(spot.done ? null : { itemId: spot.id, text: spot.item.text, shopping })}
          >
            <input type="hidden" name="item_id" value={spot.id} />
            {shopping ? (
              <input type="hidden" name="intent" value={spot.done ? "unpurchase" : "purchase"} />
            ) : (
              <>
                <input type="hidden" name="intent" value="set-status" />
                <input type="hidden" name="status" value={spot.done ? "open" : "done"} />
              </>
            )}
            <button type="submit" className={`btn btn-sm ${spot.done ? "btn-ghost" : "btn-want"}`} disabled={busy}>
              {spot.done ? "Not been yet" : "Been there"}
            </button>
          </statusFetcher.Form>
        )}
        {dir && (
          <a href={dir} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
            Directions
          </a>
        )}
        {canWrite && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onEditPlace}>
            {spot.hasCoords ? "Edit place" : "Find on the map"}
          </button>
        )}
        <a href={`#${spot.id}`} className="btn btn-ghost btn-sm">
          Details
        </a>
      </div>
    </article>
  );
}

function PlaceFinder({
  mode,
  kindField,
  mapCenterRef,
  pickMode,
  pickedCoords,
  onTogglePickMode,
  onClose,
  onSuccess,
}: {
  mode: FinderMode;
  kindField?: Field;
  mapCenterRef: { current: { lat: number; lng: number } | null };
  pickMode: boolean;
  pickedCoords: { lat: number; lng: number } | null;
  onTogglePickMode: () => void;
  onClose: () => void;
  onSuccess: (itemId?: string) => void;
}) {
  const fetcher = useFetcher<IntentReply>();
  const busy = fetcher.state !== "idle";
  const wasBusyRef = useRef(false);
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  const initialQuery = mode.kind === "edit" ? mode.item.text : "";
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<PlaceSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [manualOpen, setManualOpen] = useState(false);

  const [manualTitle, setManualTitle] = useState(mode.kind === "edit" ? mode.item.text : "");
  const [manualAddress, setManualAddress] = useState(mode.kind === "edit" ? mode.item.place?.address ?? "" : "");
  const [manualLat, setManualLat] = useState(
    mode.kind === "edit" && mode.item.place?.lat != null ? String(mode.item.place.lat) : "",
  );
  const [manualLng, setManualLng] = useState(
    mode.kind === "edit" && mode.item.place?.lng != null ? String(mode.item.place.lng) : "",
  );

  // Reflect map clicks in pickMode into manual lat/lng inputs.
  useEffect(() => {
    if (!pickedCoords) return;
    setManualLat(String(pickedCoords.lat));
    setManualLng(String(pickedCoords.lng));
    setManualOpen(true);
  }, [pickedCoords]);

  useEffect(() => {
    if (fetcher.state !== "idle") {
      wasBusyRef.current = true;
      return;
    }
    if (!wasBusyRef.current) return;
    wasBusyRef.current = false;
    if (fetcher.data?.ok) {
      onSuccessRef.current(fetcher.data.itemId);
    }
  }, [fetcher.state, fetcher.data]);

  // Debounced same-origin Photon lookup (`SPEC 43.2`).
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchError(null);
      setSearching(false);
      return;
    }

    const ac = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const params = new URLSearchParams({ q: trimmed });
        const center = mapCenterRef.current;
        if (center) {
          params.set("lat", String(center.lat));
          params.set("lon", String(center.lng));
        }
        const res = await fetch(`/app/places/search?${params.toString()}`, {
          signal: ac.signal,
          headers: { Accept: "application/json" },
        });
        const body = (await res.json().catch(() => ({}))) as { results?: PlaceSearchResult[]; error?: string };
        if (ac.signal.aborted) return;
        setResults(Array.isArray(body.results) ? body.results : []);
        setSearchError(body.error ?? null);
      } catch {
        if (!ac.signal.aborted) {
          setSearchError("Couldn't reach place search.");
        }
      } finally {
        if (!ac.signal.aborted) setSearching(false);
      }
    }, 220);

    return () => {
      ac.abort();
      window.clearTimeout(timer);
    };
  }, [query, mapCenterRef]);

  const submitResult = (r: PlaceSearchResult) => {
    const matchingKind =
      r.suggestedKind && kindField?.options?.includes(r.suggestedKind) ? r.suggestedKind : null;

    if (mode.kind === "add") {
      fetcher.submit(
        {
          intent: "add-item",
          text: r.name,
          place_name: r.name,
          place_address: r.address ?? "",
          place_lat: String(r.lat),
          place_lng: String(r.lng),
          ...(matchingKind ? { field_kind: matchingKind, field_type_kind: "choice" } : {}),
        },
        { method: "post" },
      );
      return;
    }

    const alreadyHasKind = mode.item.fields?.kind !== undefined && mode.item.fields?.kind !== "";
    fetcher.submit(
      {
        intent: "edit-item",
        item_id: mode.item.id,
        place_name: r.name,
        place_address: r.address ?? "",
        place_lat: String(r.lat),
        place_lng: String(r.lng),
        ...(!alreadyHasKind && matchingKind ? { field_kind: matchingKind } : {}),
      },
      { method: "post" },
    );
  };

  const submitWithoutPlace = () => {
    const text = query.trim();
    if (!text) return;
    fetcher.submit({ intent: "add-item", text }, { method: "post" });
  };

  return (
    <div className="map-finder" role="region" aria-label={mode.kind === "add" ? "Find a place" : `Find place for ${mode.item.text}`}>
      <div className="map-finder-head">
        <h3 className="map-finder-title">
          {mode.kind === "add" ? "Find a place" : `Place for “${mode.item.text}”`}
        </h3>
        <button type="button" className="btn-quiet" onClick={onClose}>
          Cancel
        </button>
      </div>

      <label className="field">
        <span className="label sr-only">Search places</span>
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (mode.kind === "add") setManualTitle(e.target.value);
          }}
          placeholder="Search restaurant, cafe, park, or address…"
          autoFocus
          maxLength={120}
          className="input"
        />
      </label>
      <p className="map-finder-privacy">What you type here goes to OpenStreetMap (Photon) to find the place.</p>

      {searching && <p className="hint" role="status">Searching…</p>}
      {searchError && <p className="form-error" role="status">{searchError}</p>}

      {results.length > 0 && (
        <ul className="map-finder-results" aria-label="Matching places">
          {results.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                className="map-finder-hit"
                disabled={busy}
                onClick={() => submitResult(r)}
              >
                <span className="map-finder-hit-name">{r.name}</span>
                {r.address && <span className="map-finder-hit-addr">{r.address}</span>}
                {r.suggestedKind && <span className="chip map-finder-hit-kind">{r.suggestedKind}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}

      {mode.kind === "add" && query.trim().length > 0 && (
        <button type="button" className="btn btn-ghost btn-sm w-fit" disabled={busy} onClick={submitWithoutPlace}>
          Add “{query.trim()}” without a place
        </button>
      )}

      <details
        className="map-manual-fold"
        open={manualOpen}
        onToggle={(e) => setManualOpen(e.currentTarget.open)}
      >
        <summary className="textlink-btn">Enter address or drop a pin</summary>
        <fetcher.Form
          method="post"
          className="mt-3 grid gap-2.5"
        >
          <input type="hidden" name="intent" value={mode.kind === "add" ? "add-item" : "edit-item"} />
          {mode.kind === "edit" && <input type="hidden" name="item_id" value={mode.item.id} />}

          {mode.kind === "add" && (
            <label className="field">
              <span className="label">Name</span>
              <input
                name="text"
                required
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                maxLength={500}
                placeholder="e.g. Harbor Street Books"
                className="input"
              />
            </label>
          )}
          <input type="hidden" name="place_name" value={mode.kind === "add" ? manualTitle : mode.item.place?.name ?? mode.item.text} />

          <label className="field">
            <span className="label">Address</span>
            <input
              name="place_address"
              value={manualAddress}
              onChange={(e) => setManualAddress(e.target.value)}
              maxLength={PLACE_ADDRESS_MAX}
              placeholder="Street, city"
              className="input"
            />
          </label>

          <div className="map-manual-coords">
            <label className="field">
              <span className="label">Latitude</span>
              <input
                name="place_lat"
                inputMode="decimal"
                value={manualLat}
                onChange={(e) => setManualLat(e.target.value)}
                placeholder="e.g. 45.5231"
                className="input"
              />
            </label>
            <label className="field">
              <span className="label">Longitude</span>
              <input
                name="place_lng"
                inputMode="decimal"
                value={manualLng}
                onChange={(e) => setManualLng(e.target.value)}
                placeholder="e.g. -122.6765"
                className="input"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={`btn btn-sm ${pickMode ? "btn-want" : "btn-ghost"}`}
              aria-pressed={pickMode}
              onClick={onTogglePickMode}
            >
              {pickMode ? "Picking on map…" : "Pick on map"}
            </button>
            <button type="submit" className="btn btn-want btn-sm" disabled={busy}>
              {busy ? "Saving…" : mode.kind === "add" ? "Add place" : "Save place"}
            </button>
          </div>
        </fetcher.Form>

        {mode.kind === "edit" && mode.item.place && (
          <fetcher.Form
            method="post"
            className="mt-2"
          >
            <input type="hidden" name="intent" value="edit-item" />
            <input type="hidden" name="item_id" value={mode.item.id} />
            <input type="hidden" name="place_clear" value="1" />
            <button type="submit" className="textlink-btn text-danger" disabled={busy}>
              Remove place
            </button>
          </fetcher.Form>
        )}
      </details>

      {fetcher.data?.error && (
        <p className="form-error" role="alert">
          {fetcher.data.error}
        </p>
      )}
    </div>
  );
}

/** Press Escape on the list page to close the `#itm_...` details drawer, matching CalendarView. */
function useEscapeTarget(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (!window.location.hash.startsWith("#itm_")) return;
      const idx = document.getElementById("list-index");
      if (idx) window.location.hash = "#list-index";
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled]);
}
