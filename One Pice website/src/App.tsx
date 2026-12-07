import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

type User = {
  id: string;
  name: string;
  email: string;
};

type Listing = {
  id: string;
  code: string;
  cardName?: string;
  sellerId: string;
  sellerName: string;
  price: number;
  stock: number;
  imageData?: string;
};

type Order = {
  id: string;
  listingId?: string;
  code: string;
  sellerName: string;
  buyerId: string;
  price: number;
  createdAt: string;
};

type StoreData = {
  users: User[];
  listings: Listing[];
  orders: Order[];
  activeUserId: string | null;
};

type ListingSortMode = "code" | "price-asc" | "price-desc" | "stock-desc";

const STORAGE_KEY = "grand-line-market-demo-v1";

const demoMarketListings: Listing[] = [
  { id: "demo-1", code: "OP17-001", cardName: "Edward.Newgate", sellerId: "demo-shop-1", sellerName: "Nakama Cards", price: 45, stock: 2 },
  { id: "demo-2", code: "OP17-003", cardName: "Izo", sellerId: "demo-shop-2", sellerName: "Colección Lima", price: 22.5, stock: 4 },
  { id: "demo-3", code: "OP17-008", cardName: "Jozu", sellerId: "demo-shop-1", sellerName: "Nakama Cards", price: 19, stock: 1 },
  { id: "demo-4", code: "OP16-004", cardName: "Curiel", sellerId: "demo-shop-3", sellerName: "El Tesoro TCG", price: 32, stock: 3 },
  { id: "demo-5", code: "OP16-042", cardName: "Prisoner of Impel Down", sellerId: "demo-shop-2", sellerName: "Colección Lima", price: 18.5, stock: 3 },
  { id: "demo-6", code: "OP16-056", cardName: "Mr.3 (Galdino)", sellerId: "demo-shop-4", sellerName: "Tienda Grand Line", price: 7.5, stock: 2 },
  { id: "demo-7", code: "OP16-091", cardName: "Nami", sellerId: "demo-shop-1", sellerName: "Nakama Cards", price: 15, stock: 1 },
  { id: "demo-8", code: "OP16-098", cardName: "Yamato", sellerId: "demo-shop-3", sellerName: "El Tesoro TCG", price: 22, stock: 2 },
  { id: "demo-9", code: "OP16-118", cardName: "Portgas.D.Ace", sellerId: "demo-shop-4", sellerName: "Tienda Grand Line", price: 72.5, stock: 1 },
  { id: "demo-10", code: "OP16-119", cardName: "Marshall.D.Teach", sellerId: "demo-shop-2", sellerName: "Colección Lima", price: 42, stock: 1 },
  { id: "demo-11", code: "OP17-109", cardName: "Charlotte Pudding", sellerId: "demo-shop-4", sellerName: "Tienda Grand Line", price: 11, stock: 2 },
  { id: "demo-12", code: "OP17-112", cardName: "Charlotte Linlin", sellerId: "demo-shop-1", sellerName: "Nakama Cards", price: 80, stock: 1 },
  { id: "demo-13", code: "OP17-074", cardName: "Yamato", sellerId: "demo-shop-2", sellerName: "Colección Lima", price: 18, stock: 3 },
  { id: "demo-14", code: "OP17-022", cardName: "Shanks", sellerId: "demo-shop-3", sellerName: "El Tesoro TCG", price: 55, stock: 1 },
  { id: "demo-15", code: "OP17-093", cardName: "Monkey.D.Luffy", sellerId: "demo-shop-4", sellerName: "Tienda Grand Line", price: 29.5, stock: 2 },
  { id: "demo-16", code: "OP17-080", cardName: "Usopp", sellerId: "demo-shop-1", sellerName: "Nakama Cards", price: 12, stock: 4 },
  { id: "demo-17", code: "OP17-046", cardName: "Gloriosa", sellerId: "demo-shop-2", sellerName: "Colección Lima", price: 9.5, stock: 2 },
  { id: "demo-18", code: "OP17-062", cardName: "Kaido", sellerId: "demo-shop-3", sellerName: "El Tesoro TCG", price: 37, stock: 1 },
  { id: "demo-19", code: "OP17-114", cardName: "Sweet 3 Generals", sellerId: "demo-shop-4", sellerName: "Tienda Grand Line", price: 28.5, stock: 1 },
  { id: "demo-20", code: "OP17-005", cardName: "Edward.Newgate", sellerId: "demo-shop-1", sellerName: "Nakama Cards", price: 15, stock: 2 },
  { id: "demo-21", code: "OP18-031", cardName: "Nico Robin", sellerId: "demo-shop-3", sellerName: "El Tesoro TCG", price: 23.5, stock: 3 },
  { id: "demo-22", code: "OP18-046", cardName: "Mr.0 & Ms. All Sunday", sellerId: "demo-shop-4", sellerName: "Tienda Grand Line", price: 64, stock: 1 },
  { id: "demo-23", code: "OP18-084", cardName: "Saint Gunko", sellerId: "demo-shop-2", sellerName: "Colección Lima", price: 31, stock: 2 },
  { id: "demo-24", code: "OP18-034", cardName: "Franky", sellerId: "demo-shop-1", sellerName: "Nakama Cards", price: 19, stock: 1 },
];
const demoMarketListingsById = new Map(demoMarketListings.map((listing) => [listing.id, listing] as const));

const initialData: StoreData = {
  users: [],
  activeUserId: null,
  orders: [],
  listings: demoMarketListings,
};

const pen = new Intl.NumberFormat("es-PE", {
  style: "currency",
  currency: "PEN",
  minimumFractionDigits: 2,
});

type ApiCardInfo = {
  imageUrl: string | null;
  cardType: string | null;
};

type ApiCardSuggestion = {
  code: string;
  name: string;
  imageUrl: string | null;
  cardType: string | null;
};

const CARD_API_BASE = "https://optcgapi.com";
const CARD_API_CACHE_TTL = 24 * 60 * 60 * 1000;
const cardApiCache = new Map<string, { info: ApiCardInfo | null; expiresAt: number }>();
const cardApiRequests = new Map<string, Promise<ApiCardInfo | null>>();
const cardSetCache = new Map<string, { cards: ApiCardSuggestion[]; expiresAt: number }>();
const cardSetRequests = new Map<string, Promise<ApiCardSuggestion[]>>();
let cardSetIndexCache: { setIds: string[]; expiresAt: number } | null = null;
let cardSetIndexRequest: Promise<string[]> | null = null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getCardTypeLabel(cardType: string): string {
  const labels: Record<string, string> = {
    character: "Personaje",
    event: "Evento",
    leader: "Líder",
    stage: "Escenario",
  };
  return labels[cardType.toLowerCase()] ?? cardType;
}

function getEditDistance(first: string, second: string): number {
  const previousRow = Array.from({ length: second.length + 1 }, (_, index) => index);
  for (let firstIndex = 0; firstIndex < first.length; firstIndex += 1) {
    const currentRow = [firstIndex + 1];
    for (let secondIndex = 0; secondIndex < second.length; secondIndex += 1) {
      currentRow.push(Math.min(
        currentRow[secondIndex] + 1,
        previousRow[secondIndex + 1] + 1,
        previousRow[secondIndex] + Number(first[firstIndex] !== second[secondIndex]),
      ));
    }
    previousRow.splice(0, previousRow.length, ...currentRow);
  }
  return previousRow[second.length];
}

function isWithinPriceRange(price: number, minimum: string, maximum: string): boolean {
  const min = minimum.trim() ? Number(minimum) : null;
  const max = maximum.trim() ? Number(maximum) : null;
  return (min === null || (Number.isFinite(min) && price >= min)) &&
    (max === null || (Number.isFinite(max) && price <= max));
}

function getCardSetIndex(): Promise<string[]> {
  if (cardSetIndexCache && cardSetIndexCache.expiresAt > Date.now()) {
    return Promise.resolve(cardSetIndexCache.setIds);
  }
  if (cardSetIndexRequest) return cardSetIndexRequest;

  const request = fetch(`${CARD_API_BASE}/api/allSets/?format=json`)
    .then((response) => {
      if (!response.ok) throw new Error(`La API respondió con HTTP ${response.status} al cargar los sets.`);
      return response.json() as Promise<unknown>;
    })
    .then((payload) => {
      if (!Array.isArray(payload)) throw new Error("La API devolvió un índice de sets inesperado.");
      const setIds = payload.filter(isRecord)
        .map((entry) => typeof entry.set_id === "string" ? entry.set_id.toUpperCase() : "")
        .filter(Boolean);
      if (setIds.length === 0) throw new Error("La API no devolvió ningún set.");
      cardSetIndexCache = { setIds, expiresAt: Date.now() + CARD_API_CACHE_TTL };
      return setIds;
    })
    .finally(() => {
      cardSetIndexRequest = null;
    });

  cardSetIndexRequest = request;
  return request;
}

async function getCardSetIds(prefix: string, resource: "decks" | "sets"): Promise<string[]> {
  if (resource === "decks") return [prefix.replace(/^([A-Z]+)(\d{2})$/, "$1-$2")];

  const setIds = await getCardSetIndex();
  const exactMatches = setIds.filter((setId) => setId.replace(/-/g, "") === prefix);
  if (exactMatches.length > 0) return exactMatches;

  const relatedMatches = setIds.filter((setId) => setId.split("-").includes(prefix));
  if (relatedMatches.length > 0) return relatedMatches;

  throw new Error(`La API no tiene un set asociado al prefijo ${prefix}.`);
}

function getCardSetSuggestions(prefix: string): Promise<ApiCardSuggestion[]> {
  const normalizedPrefix = prefix.toUpperCase();
  const cached = cardSetCache.get(normalizedPrefix);
  if (cached && cached.expiresAt > Date.now()) return Promise.resolve(cached.cards);
  if (cached) cardSetCache.delete(normalizedPrefix);

  const pendingRequest = cardSetRequests.get(normalizedPrefix);
  if (pendingRequest) return pendingRequest;

  const resource = normalizedPrefix.startsWith("ST") ? "decks" : "sets";
  const request = getCardSetIds(normalizedPrefix, resource)
    .then((setIds) => Promise.all(setIds.map((setId) =>
      fetch(`${CARD_API_BASE}/api/${resource}/${encodeURIComponent(setId)}/?format=json`)
        .then((response) => {
          if (!response.ok) throw new Error(`La API respondió con HTTP ${response.status} al buscar el set ${setId}.`);
          return response.json() as Promise<unknown>;
        }),
    )))
    .then((payloads) => {
      const suggestions = new Map<string, { card: ApiCardSuggestion; isBaseArt: boolean }>();
      payloads.forEach((payload) => {
        if (!Array.isArray(payload)) throw new Error("La API devolvió un formato de set inesperado.");
        payload.filter(isRecord).forEach((entry) => {
          const code = typeof entry.card_set_id === "string" ? entry.card_set_id.toUpperCase() : "";
          if (!/^[A-Z]{2}\d{2}-\d{3}$/.test(code) || !code.startsWith(`${normalizedPrefix}-`)) return;

          let imageUrl: string | null = null;
          if (typeof entry.card_image === "string") {
            const parsedUrl = new URL(entry.card_image);
            if (parsedUrl.protocol === "https:") imageUrl = parsedUrl.href;
          }
          const suggestion = {
            code,
            name: typeof entry.card_name === "string" ? entry.card_name : code,
            imageUrl,
            cardType: typeof entry.card_type === "string" && entry.card_type.trim()
              ? entry.card_type.trim()
              : null,
          };
          const existing = suggestions.get(code);
          const isBaseArt = typeof entry.card_image_id === "string" && entry.card_image_id.toUpperCase() === code;
          if (!existing || (isBaseArt && !existing.isBaseArt)) {
            suggestions.set(code, { card: suggestion, isBaseArt });
          }
        });
      });

      const cards = Array.from(suggestions.values(), ({ card }) => card)
        .sort((first, second) => first.code.localeCompare(second.code));
      cards.forEach((card) => {
        if (card.imageUrl || card.cardType) {
          cardApiCache.set(card.code, {
            info: { imageUrl: card.imageUrl, cardType: card.cardType },
            expiresAt: Date.now() + CARD_API_CACHE_TTL,
          });
        }
      });
      cardSetCache.set(normalizedPrefix, {
        cards,
        expiresAt: Date.now() + (cards.length ? CARD_API_CACHE_TTL : 10 * 60 * 1000),
      });
      return cards;
    })
    .finally(() => cardSetRequests.delete(normalizedPrefix));

  cardSetRequests.set(normalizedPrefix, request);
  return request;
}

function getCardApiInfo(code: string): Promise<ApiCardInfo | null> {
  const normalizedCode = code.trim().toUpperCase();
  const cached = cardApiCache.get(normalizedCode);
  if (cached && cached.expiresAt > Date.now()) return Promise.resolve(cached.info);
  if (cached) cardApiCache.delete(normalizedCode);

  const pendingRequest = cardApiRequests.get(normalizedCode);
  if (pendingRequest) return pendingRequest;

  const setPrefix = normalizedCode.slice(0, 4);
  const request = getCardSetSuggestions(setPrefix)
    .then((cards) => {
      const card = cards.find((suggestion) => suggestion.code === normalizedCode);
      return card ? { imageUrl: card.imageUrl, cardType: card.cardType } : null;
    })
    .then((info) => {
      cardApiCache.set(normalizedCode, {
        info,
        expiresAt: Date.now() + (info ? CARD_API_CACHE_TTL : 10 * 60 * 1000),
      });
      return info;
    })
    .finally(() => cardApiRequests.delete(normalizedCode));

  cardApiRequests.set(normalizedCode, request);
  return request;
}

async function encodeCardImage(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Usa una imagen JPG, PNG o WebP.");
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error("La imagen debe pesar menos de 10 MB.");
  }

  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 900 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No se pudo procesar la imagen en este navegador.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.78);
  } finally {
    bitmap.close();
  }
}

function CardArtwork({
  code,
  imageData,
  large = false,
  compact = false,
}: {
  code: string;
  imageData?: string;
  large?: boolean;
  compact?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [apiResult, setApiResult] = useState<{ code: string; info: ApiCardInfo | null } | null>(null);
  const [lookupStatus, setLookupStatus] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const normalizedCode = code.toUpperCase();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    if (!("IntersectionObserver" in window)) {
      setShouldLoad(true);
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setShouldLoad(true);
        observer.disconnect();
      }
    }, { rootMargin: "180px" });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (imageData || !shouldLoad) return;
    let active = true;
    setLookupStatus("loading");
    getCardApiInfo(normalizedCode)
      .then((info) => {
        if (!active) return;
        setApiResult({ code: normalizedCode, info });
        setLookupStatus(info?.imageUrl ? "ready" : "missing");
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error(`No se pudo obtener la imagen de ${normalizedCode} desde la API.`, error);
        setLookupStatus("error");
      });
    return () => {
      active = false;
    };
  }, [imageData, normalizedCode, shouldLoad]);

  const imageUrl = imageData ?? (apiResult?.code === normalizedCode ? apiResult.info?.imageUrl ?? null : null);
  const imageFailed = imageUrl !== null && failedImageUrl === imageUrl;
  const imageMessage = lookupStatus === "loading"
    ? "Buscando imagen por código…"
    : lookupStatus === "error"
      ? "API no disponible"
      : "Imagen no disponible";

  return (
    <div
      ref={containerRef}
      className={`product-art art-tone-${Number(code.slice(-1)) % 4}${large ? " product-art-detail" : ""}${compact ? " product-art-compact" : ""}`}
    >
      {imageUrl && !imageFailed ? (
        <img
          className="product-image"
          src={imageUrl}
          alt={`Carta ${code}`}
          loading="lazy"
          decoding="async"
          onError={() => {
            console.error(`No se pudo cargar la imagen de ${normalizedCode}.`);
            setFailedImageUrl(imageUrl);
          }}
        />
      ) : (
        <>
          <span className="product-monogram">GL</span>
          <span className="product-photo-pending">
            {imageFailed ? "Imagen no disponible" : shouldLoad ? imageMessage : "Imagen por código"}
          </span>
        </>
      )}
      <span className="product-series">{code.split("-")[0]}</span>
      <span className="product-code">{code}</span>
    </div>
  );
}

function readStore(): StoreData {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return initialData;

  try {
    const savedStore = JSON.parse(saved) as StoreData;
    const storedListingIds = new Set(savedStore.listings.map((listing) => listing.id));
    const savedListings = savedStore.listings.map((listing) => {
      const demoListing = demoMarketListingsById.get(listing.id);
      return demoListing?.cardName && !listing.cardName
        ? { ...listing, cardName: demoListing.cardName }
        : listing;
    });
    const missingDemoListings = demoMarketListings.filter((listing) => !storedListingIds.has(listing.id));
    return {
      ...savedStore,
      listings: [...savedListings, ...missingDemoListings],
    };
  } catch (error) {
    console.error("No se pudieron leer los datos guardados de la demo.", error);
    return initialData;
  }
}

function App() {
  const [store, setStore] = useState<StoreData>(readStore);
  const [authMode, setAuthMode] = useState<"register" | "login" | null>(null);
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [sortMode, setSortMode] = useState<ListingSortMode>("code");
  const [marketPriceMin, setMarketPriceMin] = useState("");
  const [marketPriceMax, setMarketPriceMax] = useState("");
  const [marketSellerFilter, setMarketSellerFilter] = useState("all");
  const [marketStockFilter, setMarketStockFilter] = useState<"all" | "single" | "multiple">("all");
  const [marketCardTypeFilter, setMarketCardTypeFilter] = useState("all");
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const [newCardCode, setNewCardCode] = useState("");
  const [newCardImageName, setNewCardImageName] = useState("");
  const [newCardImageFile, setNewCardImageFile] = useState<File | null>(null);
  const [newCardImagePreview, setNewCardImagePreview] = useState<string>();
  const [isAddingCard, setIsAddingCard] = useState(false);
  const [recentlyAddedListingId, setRecentlyAddedListingId] = useState<string | null>(null);
  const [cardSetLookup, setCardSetLookup] = useState<{
    prefix: string;
    status: "loading" | "ready" | "error";
    cards: ApiCardSuggestion[];
  } | null>(null);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const [inventorySearch, setInventorySearch] = useState("");
  const [inventoryStatusFilter, setInventoryStatusFilter] = useState<"all" | "market" | "draft" | "low">("all");
  const [inventorySeriesFilter, setInventorySeriesFilter] = useState("all");
  const [inventoryPriceMin, setInventoryPriceMin] = useState("");
  const [inventoryPriceMax, setInventoryPriceMax] = useState("");
  const [inventorySortMode, setInventorySortMode] = useState<ListingSortMode>("code");
  const [inventoryCardTypeFilter, setInventoryCardTypeFilter] = useState("all");
  const [ordersCardTypeFilter, setOrdersCardTypeFilter] = useState("all");
  const [cardTypesByCode, setCardTypesByCode] = useState<Record<string, string>>({});
  const [cardTypeLookupStatus, setCardTypeLookupStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [activePage, setActivePage] = useState<"market" | "inventory" | "orders" | "profile">("market");
  const [seriesFilter, setSeriesFilter] = useState("all");
  const [setPrefix, setSetPrefix] = useState("OP17");
  const [lastCardNumber, setLastCardNumber] = useState("120");

  const activeUser = store.users.find((user) => user.id === store.activeUserId) ?? null;
  const myOrders = useMemo(
    () => store.orders.filter((order) => order.buyerId === activeUser?.id),
    [activeUser?.id, store.orders],
  );
  const isNewCardCodeValid = /^[A-Z]{2}\d{2}-\d{3}$/.test(newCardCode);
  const normalizedCardCode = newCardCode.trim().toUpperCase();
  const cardCodeParts = normalizedCardCode.match(/^([A-Z]{2}\d{2})(?:-(.*))?$/);
  const suggestionSetPrefix = cardCodeParts?.[1] ?? null;
  const suggestionSuffix = cardCodeParts?.[2] ?? "";
  const myListings = useMemo(
    () => store.listings.filter((listing) => listing.sellerId === activeUser?.id),
    [activeUser?.id, store.listings],
  );
  const bulkSetPrefix = setPrefix.trim().toUpperCase();
  const bulkLastNumber = Number(lastCardNumber);
  const isBulkRangeValid = /^[A-Z]{2}\d{2}$/.test(bulkSetPrefix) &&
    Number.isInteger(bulkLastNumber) && bulkLastNumber >= 1 && bulkLastNumber <= 999;
  const bulkNewCodeCount = useMemo(() => {
    if (!isBulkRangeValid) return null;
    const existingCodes = new Set(myListings.map((listing) => listing.code));
    let count = 0;
    for (let number = 1; number <= bulkLastNumber; number += 1) {
      if (!existingCodes.has(`${bulkSetPrefix}-${String(number).padStart(3, "0")}`)) count += 1;
    }
    return count;
  }, [bulkLastNumber, bulkSetPrefix, isBulkRangeValid, myListings]);
  const cardSuggestions = useMemo(() => {
    if (
      !suggestionSetPrefix ||
      cardSetLookup?.prefix !== suggestionSetPrefix ||
      cardSetLookup.status !== "ready"
    ) return [];

    const existingCodes = new Set(myListings.map((listing) => listing.code));
    return cardSetLookup.cards
      .map((card) => {
        const codeSuffix = card.code.slice(suggestionSetPrefix.length + 1);
        const comparableSuffix = codeSuffix.slice(0, suggestionSuffix.length);
        const startsWithQuery = card.code.startsWith(normalizedCardCode);
        return {
          ...card,
          alreadyAdded: existingCodes.has(card.code),
          score: suggestionSuffix
            ? startsWithQuery ? 0 : getEditDistance(suggestionSuffix, comparableSuffix)
            : 0,
          startsWithQuery,
        };
      })
      .filter((card) => !suggestionSuffix || card.startsWithQuery || card.score <= 1)
      .sort((first, second) =>
        first.score - second.score ||
        Number(first.alreadyAdded) - Number(second.alreadyAdded) ||
        first.code.localeCompare(second.code),
      )
      .slice(0, 6);
  }, [cardSetLookup, myListings, normalizedCardCode, suggestionSetPrefix, suggestionSuffix]);
  const hasExactCardSuggestion = cardSetLookup?.prefix === suggestionSetPrefix &&
    cardSetLookup.cards.some((card) => card.code === normalizedCardCode);
  const showCardSuggestionPanel = suggestionsOpen && Boolean(suggestionSetPrefix) &&
    (!isNewCardCodeValid || !hasExactCardSuggestion);
  const isCardSuggestionLoading = Boolean(suggestionSetPrefix) &&
    (cardSetLookup?.prefix !== suggestionSetPrefix || cardSetLookup.status === "loading");
  const inventoryStats = useMemo(() => myListings.reduce(
    (stats, listing) => ({
      codes: stats.codes + 1,
      published: stats.published + Number(listing.stock > 0),
      units: stats.units + listing.stock,
      drafts: stats.drafts + Number(listing.stock === 0),
      lowStock: stats.lowStock + Number(listing.stock > 0 && listing.stock <= 2),
    }),
    { codes: 0, published: 0, units: 0, drafts: 0, lowStock: 0 },
  ), [myListings]);
  const inventorySeries = useMemo(
    () => Array.from(new Set(myListings.map((listing) => listing.code.split("-")[0])))
      .sort((first, second) => first.localeCompare(second)),
    [myListings],
  );
  const activeInventorySeries = inventorySeries.includes(inventorySeriesFilter)
    ? inventorySeriesFilter
    : "all";
  const typeSourceCodes = useMemo(() => {
    if (activePage === "market") {
      return store.listings
        .filter((listing) => listing.stock > 0 && listing.sellerId !== activeUser?.id)
        .map((listing) => listing.code);
    }
    if (activePage === "inventory") return myListings.map((listing) => listing.code);
    if (activePage === "orders") return myOrders.map((order) => order.code);
    return [];
  }, [activePage, activeUser?.id, myListings, myOrders, store.listings]);
  const typeSetPrefixes = useMemo(
    () => Array.from(new Set(typeSourceCodes.map((code) => code.slice(0, 4))))
      .filter(Boolean)
      .sort((first, second) => first.localeCompare(second)),
    [typeSourceCodes],
  );
  const cardTypeOptions = useMemo(
    () => Array.from(new Set(typeSourceCodes.map((code) => cardTypesByCode[code]).filter((type): type is string => Boolean(type))))
      .sort((first, second) => getCardTypeLabel(first).localeCompare(getCardTypeLabel(second))),
    [cardTypesByCode, typeSourceCodes],
  );
  const hasUnidentifiedCardTypes = (cardTypeLookupStatus === "ready" || cardTypeLookupStatus === "error") &&
    typeSourceCodes.some((code) => !cardTypesByCode[code]);
  const marketTypeFilterAvailable = marketCardTypeFilter === "all" ||
    cardTypeOptions.includes(marketCardTypeFilter) ||
    (marketCardTypeFilter === "unknown" && hasUnidentifiedCardTypes);
  const inventoryTypeFilterAvailable = inventoryCardTypeFilter === "all" ||
    cardTypeOptions.includes(inventoryCardTypeFilter) ||
    (inventoryCardTypeFilter === "unknown" && hasUnidentifiedCardTypes);
  const ordersTypeFilterAvailable = ordersCardTypeFilter === "all" ||
    cardTypeOptions.includes(ordersCardTypeFilter) ||
    (ordersCardTypeFilter === "unknown" && hasUnidentifiedCardTypes);
  const activeMarketCardTypeFilter = marketTypeFilterAvailable ? marketCardTypeFilter : "all";
  const activeInventoryCardTypeFilter = inventoryTypeFilterAvailable ? inventoryCardTypeFilter : "all";
  const activeOrdersCardTypeFilter = ordersTypeFilterAvailable ? ordersCardTypeFilter : "all";
  const inventoryListings = useMemo(() => {
    const term = inventorySearch.trim().toUpperCase();
    return myListings.filter((listing) =>
      (!term || listing.code.includes(term)) &&
      (activeInventorySeries === "all" || listing.code.startsWith(`${activeInventorySeries}-`)) &&
      (activeInventoryCardTypeFilter === "all" ||
        (activeInventoryCardTypeFilter === "unknown"
          ? !cardTypesByCode[listing.code]
          : cardTypesByCode[listing.code] === activeInventoryCardTypeFilter)) &&
      (inventoryStatusFilter !== "market" || listing.stock > 0) &&
      (inventoryStatusFilter !== "draft" || listing.stock === 0) &&
      (inventoryStatusFilter !== "low" || (listing.stock > 0 && listing.stock <= 2)) &&
      isWithinPriceRange(listing.price, inventoryPriceMin, inventoryPriceMax),
    ).sort((first, second) => {
      if (inventorySortMode === "price-asc") return first.price - second.price;
      if (inventorySortMode === "price-desc") return second.price - first.price;
      if (inventorySortMode === "stock-desc") return second.stock - first.stock;
      return first.code.localeCompare(second.code);
    });
  }, [activeInventoryCardTypeFilter, activeInventorySeries, cardTypesByCode, inventoryPriceMax, inventoryPriceMin, inventorySearch, inventorySortMode, inventoryStatusFilter, myListings]);
  const availableSeries = useMemo(() => {
    const counts = new Map<string, number>();
    store.listings.forEach((listing) => {
      if (listing.stock < 1 || listing.sellerId === activeUser?.id) return;
      const series = listing.code.split("-")[0];
      counts.set(series, (counts.get(series) ?? 0) + 1);
    });
    return Array.from(counts, ([series, count]) => ({ series, count }))
      .sort((first, second) => first.series.localeCompare(second.series));
  }, [activeUser?.id, store.listings]);
  const activeSeriesFilter = availableSeries.some((option) => option.series === seriesFilter)
    ? seriesFilter
    : "all";
  const marketSellers = useMemo(() => {
    const sellers = new Map<string, number>();
    store.listings.forEach((listing) => {
      if (listing.stock > 0 && listing.sellerId !== activeUser?.id) {
        sellers.set(listing.sellerName, (sellers.get(listing.sellerName) ?? 0) + 1);
      }
    });
    return Array.from(sellers, ([name, count]) => ({ name, count }))
      .sort((first, second) => first.name.localeCompare(second.name));
  }, [activeUser?.id, store.listings]);
  const activeMarketSeller = marketSellers.some((seller) => seller.name === marketSellerFilter)
    ? marketSellerFilter
    : "all";
  const availableListings = useMemo(() => {
    const term = search.trim().toUpperCase();
    return store.listings.filter(
      (listing) =>
        listing.stock > 0 &&
        (!term || listing.code.includes(term) || listing.cardName?.toUpperCase().includes(term)) &&
        (activeSeriesFilter === "all" || listing.code.startsWith(`${activeSeriesFilter}-`)) &&
        (activeMarketCardTypeFilter === "all" ||
          (activeMarketCardTypeFilter === "unknown"
            ? !cardTypesByCode[listing.code]
            : cardTypesByCode[listing.code] === activeMarketCardTypeFilter)) &&
        (activeMarketSeller === "all" || listing.sellerName === activeMarketSeller) &&
        (marketStockFilter === "all" ||
          (marketStockFilter === "single" ? listing.stock === 1 : listing.stock >= 2)) &&
        isWithinPriceRange(listing.price, marketPriceMin, marketPriceMax) &&
        listing.sellerId !== activeUser?.id,
    ).sort((first, second) => {
      if (sortMode === "price-asc") return first.price - second.price;
      if (sortMode === "price-desc") return second.price - first.price;
      if (sortMode === "stock-desc") return second.stock - first.stock;
      return first.code.localeCompare(second.code);
    });
  }, [activeMarketCardTypeFilter, activeMarketSeller, activeSeriesFilter, activeUser?.id, cardTypesByCode, marketPriceMax, marketPriceMin, marketStockFilter, search, sortMode, store.listings]);
  const filteredOrders = useMemo(
    () => myOrders.filter((order) =>
      activeOrdersCardTypeFilter === "all" ||
      (activeOrdersCardTypeFilter === "unknown"
        ? !cardTypesByCode[order.code]
        : cardTypesByCode[order.code] === activeOrdersCardTypeFilter),
    ),
    [activeOrdersCardTypeFilter, cardTypesByCode, myOrders],
  );
  const hasMarketFilters = Boolean(
    search.trim() ||
    activeSeriesFilter !== "all" ||
    activeMarketCardTypeFilter !== "all" ||
    activeMarketSeller !== "all" ||
    marketStockFilter !== "all" ||
    marketPriceMin ||
    marketPriceMax ||
    sortMode !== "code",
  );
  const hasInventoryFilters = Boolean(
    inventorySearch.trim() ||
    inventoryStatusFilter !== "all" ||
    activeInventorySeries !== "all" ||
    activeInventoryCardTypeFilter !== "all" ||
    inventoryPriceMin ||
    inventoryPriceMax ||
    inventorySortMode !== "code",
  );
  const hasOrdersFilters = activeOrdersCardTypeFilter !== "all";
  const selectedListing = store.listings.find(
    (listing) => listing.id === selectedListingId && listing.stock > 0,
  ) ?? null;

  useEffect(() => {
    let active = true;
    if (typeSetPrefixes.length === 0) {
      setCardTypeLookupStatus("ready");
      return () => {
        active = false;
      };
    }

    setCardTypeLookupStatus("loading");
    void Promise.all(typeSetPrefixes.map(async (prefix) => {
      try {
        return { cards: await getCardSetSuggestions(prefix), prefix };
      } catch (error) {
        console.error(`No se pudieron cargar los tipos de carta del set ${prefix}.`, error);
        return { cards: null, prefix };
      }
    })).then((results) => {
      if (!active) return;
      setCardTypesByCode((current) => {
        const next = { ...current };
        results.forEach(({ cards }) => {
          cards?.forEach((card) => {
            if (card.cardType) next[card.code] = card.cardType;
          });
        });
        return next;
      });
      setCardTypeLookupStatus(results.some(({ cards }) => cards === null) ? "error" : "ready");
    });

    return () => {
      active = false;
    };
  }, [typeSetPrefixes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (error) {
      console.error("No se pudieron guardar los datos de la demo.", error);
      setNotice("No se pudieron guardar los cambios. Libera espacio del navegador e inténtalo otra vez.");
    }
  }, [store]);

  useEffect(() => {
    if (!newCardImageFile) {
      setNewCardImagePreview(undefined);
      return;
    }

    const previewUrl = URL.createObjectURL(newCardImageFile);
    setNewCardImagePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [newCardImageFile]);

  useEffect(() => {
    if (!suggestionSetPrefix) {
      setCardSetLookup(null);
      return;
    }

    let active = true;
    const timeoutId = window.setTimeout(() => {
      setCardSetLookup({ prefix: suggestionSetPrefix, status: "loading", cards: [] });
      getCardSetSuggestions(suggestionSetPrefix)
        .then((cards) => {
          if (active) setCardSetLookup({ prefix: suggestionSetPrefix, status: "ready", cards });
        })
        .catch((error: unknown) => {
          if (!active) return;
          console.error(`No se pudieron cargar sugerencias para ${suggestionSetPrefix}.`, error);
          setCardSetLookup({ prefix: suggestionSetPrefix, status: "error", cards: [] });
        });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [suggestionSetPrefix]);

  function requireAccount() {
    if (activeUser) return true;
    setNotice("Crea una cuenta demo para continuar.");
    setAuthMode("register");
    return false;
  }

  function navigateToPage(page: typeof activePage) {
    setActivePage(page);
    window.scrollTo(0, 0);
  }

  function selectCardSuggestion(card: ApiCardSuggestion) {
    setNewCardCode(card.code);
    setSuggestionsOpen(false);
    setActiveSuggestionIndex(-1);
  }

  function handleCardCodeKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setSuggestionsOpen(false);
      setActiveSuggestionIndex(-1);
      return;
    }
    if (!showCardSuggestionPanel || cardSuggestions.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveSuggestionIndex((current) => Math.min(current + 1, cardSuggestions.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveSuggestionIndex((current) => Math.max(current - 1, 0));
    } else if (event.key === "Enter" && activeSuggestionIndex >= 0) {
      event.preventDefault();
      const selectedSuggestion = cardSuggestions[activeSuggestionIndex];
      if (selectedSuggestion) selectCardSuggestion(selectedSuggestion);
    }
  }

  function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim().toLowerCase();

    if (!name || !email) return;
    if (store.users.some((user) => user.email === email)) {
      setNotice("Ese correo ya tiene una cuenta en esta demo. Inicia sesión.");
      setAuthMode("login");
      return;
    }

    const user = { id: crypto.randomUUID(), name, email };
    setStore((current) => ({
      ...current,
      users: [...current.users, user],
      activeUserId: user.id,
    }));
    setAuthMode(null);
    setNotice(`¡Bienvenido, ${name}! Tu cuenta demo está lista.`);
  }

  function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const user = store.users.find((candidate) => candidate.email === email);
    if (!user) {
      setNotice("No encontramos esa cuenta en este navegador. Crea una cuenta demo.");
      return;
    }

    setStore((current) => ({ ...current, activeUserId: user.id }));
    setAuthMode(null);
    setNotice(`Sesión iniciada como ${user.name}.`);
  }

  async function addSingleCard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!requireAccount()) return;

    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const code = String(form.get("code") ?? "").trim().toUpperCase();
    if (!/^[A-Z]{2}\d{2}-\d{3}$/.test(code)) {
      setNotice("Usa el formato de código OP17-001.");
      return;
    }
    if (myListings.some((listing) => listing.code === code)) {
      setNotice(`${code} ya está en tu catálogo.`);
      return;
    }
    const price = Number(form.get("price") ?? 0);
    const stock = Number(form.get("stock") ?? 0);
    if (!Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0) {
      setNotice("Ingresa un precio y un stock válido. El stock debe ser un número entero desde 0.");
      return;
    }

    const imageFile = form.get("image");
    let imageData: string | undefined;
    if (imageFile instanceof File && imageFile.size > 0) {
      setIsAddingCard(true);
      try {
        imageData = await encodeCardImage(imageFile);
      } catch (error) {
        console.error("No se pudo procesar la imagen de la carta.", error);
        setNotice(error instanceof Error ? error.message : "No se pudo procesar la imagen.");
        return;
      } finally {
        setIsAddingCard(false);
      }
    }

    const listing: Listing = {
      id: crypto.randomUUID(),
      code,
      sellerId: activeUser!.id,
      sellerName: activeUser!.name,
      price,
      stock,
      imageData,
    };
    setStore((current) => ({ ...current, listings: [...current.listings, listing] }));
    formElement.reset();
    setNewCardCode("");
    setNewCardImageName("");
    setNewCardImageFile(null);
    setInventorySearch(code);
    setInventoryStatusFilter("all");
    setInventorySeriesFilter("all");
    setInventoryPriceMin("");
    setInventoryPriceMax("");
    setInventorySortMode("code");
    setInventoryCardTypeFilter("all");
    setRecentlyAddedListingId(listing.id);
    setNotice(
      stock > 0
        ? `${code} agregado con ${stock} unidades a ${pen.format(price)} y ya aparece en el mercado.`
        : `${code} agregado con stock 0. Asigna stock cuando quieras publicarlo en el mercado.`,
    );
  }

  async function uploadCardImage(listingId: string, file?: File) {
    if (!file || !requireAccount()) return;

    try {
      const imageData = await encodeCardImage(file);
      setStore((current) => ({
        ...current,
        listings: current.listings.map((listing) =>
          listing.id === listingId && listing.sellerId === activeUser!.id
            ? { ...listing, imageData }
            : listing,
        ),
      }));
      setNotice("Foto de la carta guardada.");
    } catch (error) {
      console.error("No se pudo guardar la foto de la carta.", error);
      setNotice(error instanceof Error ? error.message : "No se pudo guardar la foto.");
    }
  }

  function addSet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!requireAccount()) return;

    const prefix = setPrefix.trim().toUpperCase();
    const last = Number(lastCardNumber);
    if (!/^[A-Z]{2}\d{2}$/.test(prefix) || !Number.isInteger(last) || last < 1 || last > 999) {
      setNotice("Ingresa un set como OP17 y un último número entre 1 y 999.");
      return;
    }

    const existing = new Set(
      myListings.filter((listing) => listing.code.startsWith(`${prefix}-`)).map((listing) => listing.code),
    );
    const additions: Listing[] = [];
    for (let number = 1; number <= last; number += 1) {
      const code = `${prefix}-${String(number).padStart(3, "0")}`;
      if (!existing.has(code)) {
        additions.push({
          id: crypto.randomUUID(),
          code,
          sellerId: activeUser!.id,
          sellerName: activeUser!.name,
          price: 0,
          stock: 0,
        });
      }
    }

    setStore((current) => ({ ...current, listings: [...current.listings, ...additions] }));
    setNotice(
      additions.length
        ? `Se agregaron ${additions.length} códigos ${prefix} con stock 0; no generan stock ni aparecen en el mercado.`
        : `Ya tenías todos los códigos ${prefix} hasta ${String(last).padStart(3, "0")}.`,
    );
  }

  function updateListing(id: string, field: "price" | "stock", value: string) {
    const number = Number(value);
    if (!Number.isFinite(number) || number < 0) return;
    setStore((current) => ({
      ...current,
      listings: current.listings.map((listing) =>
        listing.id === id ? { ...listing, [field]: number } : listing,
      ),
    }));
  }

  function buy(listingId: string) {
    if (!requireAccount()) return;
    const listing = store.listings.find((item) => item.id === listingId);
    if (!listing || listing.stock < 1) return;

    const order: Order = {
      id: crypto.randomUUID(),
      listingId: listing.id,
      code: listing.code,
      sellerName: listing.sellerName,
      buyerId: activeUser!.id,
      price: listing.price,
      createdAt: new Date().toISOString(),
    };
    setStore((current) => ({
      ...current,
      listings: current.listings.map((item) =>
        item.id === listingId ? { ...item, stock: item.stock - 1 } : item,
      ),
      orders: [order, ...current.orders],
    }));
    setNotice(`Compra demo registrada: ${listing.code} por ${pen.format(listing.price)}.`);
  }

  function signOut() {
    setStore((current) => ({ ...current, activeUserId: null }));
    navigateToPage("market");
    setNotice("Se cerró la sesión demo.");
  }

  function updateProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeUser) return;

    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    if (!name || !email) return;

    if (store.users.some((user) => user.id !== activeUser.id && user.email === email)) {
      setNotice("Ese correo ya está asociado a otra cuenta demo.");
      return;
    }

    setStore((current) => ({
      ...current,
      users: current.users.map((user) =>
        user.id === activeUser.id ? { ...user, name, email } : user,
      ),
      listings: current.listings.map((listing) =>
        listing.sellerId === activeUser.id ? { ...listing, sellerName: name } : listing,
      ),
    }));
    setNotice("Se actualizaron los datos de tu usuario.");
  }

  return (
    <>
      <header className="topbar">
        <a className="brand" href="#mercado" onClick={() => navigateToPage("market")} aria-label="Grand Line Market, inicio">
          <span className="brand-mark">GL</span>
          <span>GRAND LINE <b>MARKET</b></span>
        </a>
        <nav className="main-nav" aria-label="Navegación principal">
          <button
            className={activePage === "market" ? "nav-item nav-item-active" : "nav-item"}
            aria-current={activePage === "market" ? "page" : undefined}
            onClick={() => navigateToPage("market")}
          >
            Cartas en circulación
          </button>
          <button
            className={activePage === "inventory" ? "nav-item nav-item-active" : "nav-item"}
            aria-current={activePage === "inventory" ? "page" : undefined}
            onClick={() => navigateToPage("inventory")}
          >
            Mi inventario
          </button>
          <button
            className={activePage === "orders" ? "nav-item nav-item-active" : "nav-item"}
            aria-current={activePage === "orders" ? "page" : undefined}
            onClick={() => navigateToPage("orders")}
          >
            Mis compras
          </button>
          <button
            className={activePage === "profile" ? "nav-item nav-item-active" : "nav-item"}
            aria-current={activePage === "profile" ? "page" : undefined}
            onClick={() => navigateToPage("profile")}
          >
            Mi usuario
          </button>
        </nav>
        <div className="account-actions">
          {activeUser ? (
            <button className="button button-outline button-small" onClick={signOut}>Salir</button>
          ) : (
            <>
              <button className="button button-text" onClick={() => setAuthMode("login")}>Ingresar</button>
              <button className="button button-dark button-small" onClick={() => setAuthMode("register")}>Crear cuenta</button>
            </>
          )}
        </div>
      </header>

      <main>
        {activePage === "market" && (
        <section className="market-section market-page section-wrap" id="mercado">
          <div className="section-heading">
            <div>
              <p className="eyebrow">EL MERCADO</p>
              <h2>Cartas en <em>circulación</em></h2>
              <p className="market-intro">Busca por código o expansión; abre una carta para ver sus detalles antes de comprar.</p>
              <p className="market-demo-note">Ofertas de ejemplo: precios y stock son simulados.</p>
            </div>
            <div className="market-tools">
              <label className="search-box">
                <span aria-hidden="true">⌕</span>
                <input
                  type="search"
                  placeholder="Busca una carta o código"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  aria-label="Buscar cartas por nombre o código"
                />
                {search && (
                  <button
                    className="search-clear"
                    type="button"
                    aria-label="Limpiar búsqueda"
                    onClick={() => setSearch("")}
                  >
                    ×
                  </button>
                )}
              </label>
              <label className="sort-box">
                Ordenar
                <select value={sortMode} onChange={(event) => {
                  const value = event.currentTarget.value;
                  if (value === "code" || value === "price-asc" || value === "price-desc" || value === "stock-desc") setSortMode(value);
                }}>
                  <option value="code">Código</option>
                  <option value="price-asc">Menor precio</option>
                  <option value="price-desc">Mayor precio</option>
                  <option value="stock-desc">Más stock</option>
                </select>
              </label>
              <span className="listing-count">{availableListings.length} DISPONIBLES</span>
            </div>
          </div>
          <div className="market-filter-row">
            <div className="series-filter-group" role="group" aria-label="Filtrar por expansión">
              <span className="filter-caption">EXPANSIÓN</span>
              <button
                className={activeSeriesFilter === "all" ? "series-chip series-chip-active" : "series-chip"}
                type="button"
                aria-pressed={activeSeriesFilter === "all"}
                onClick={() => setSeriesFilter("all")}
              >
                Todas <b>{availableSeries.reduce((total, option) => total + option.count, 0)}</b>
              </button>
              {availableSeries.map(({ series, count }) => (
                <button
                  className={activeSeriesFilter === series ? "series-chip series-chip-active" : "series-chip"}
                  type="button"
                  aria-pressed={activeSeriesFilter === series}
                  key={series}
                  onClick={() => setSeriesFilter(series)}
                >
                  {series} <b>{count}</b>
                </button>
              ))}
            </div>
            {hasMarketFilters && (
              <button
                className="clear-filters"
                type="button"
                onClick={() => {
                  setSearch("");
                  setSeriesFilter("all");
                  setMarketSellerFilter("all");
                  setMarketStockFilter("all");
                  setMarketCardTypeFilter("all");
                  setMarketPriceMin("");
                  setMarketPriceMax("");
                  setSortMode("code");
                }}
              >
                Limpiar filtros <span aria-hidden="true">×</span>
              </button>
            )}
          </div>
          <div className="market-filter-controls" aria-label="Más filtros del mercado">
            <label className="filter-field">
              <span>Vendedor</span>
              <select
                value={activeMarketSeller}
                onChange={(event) => setMarketSellerFilter(event.currentTarget.value)}
                aria-label="Filtrar por vendedor"
              >
                <option value="all">Todos</option>
                {marketSellers.map((seller) => (
                  <option key={seller.name} value={seller.name}>{seller.name} ({seller.count})</option>
                ))}
              </select>
            </label>
            <label className="filter-field">
              <span>Tipo de carta</span>
              <select
                value={activeMarketCardTypeFilter}
                onChange={(event) => setMarketCardTypeFilter(event.currentTarget.value)}
                aria-label="Filtrar mercado por tipo de carta"
                disabled={cardTypeLookupStatus === "loading" && cardTypeOptions.length === 0}
              >
                <option value="all">Todos los tipos</option>
                {cardTypeOptions.map((cardType) => (
                  <option key={cardType} value={cardType}>{getCardTypeLabel(cardType)}</option>
                ))}
                {hasUnidentifiedCardTypes && <option value="unknown">Tipo no disponible</option>}
                {cardTypeOptions.length === 0 && cardTypeLookupStatus === "loading" && (
                  <option value="loading" disabled>Cargando tipos…</option>
                )}
                {cardTypeOptions.length === 0 && cardTypeLookupStatus === "error" && (
                  <option value="error" disabled>Tipos no disponibles</option>
                )}
              </select>
            </label>
            <fieldset className="price-range-filter">
              <legend>Precio (S/)</legend>
              <label>
                <span className="visually-hidden">Precio mínimo</span>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={marketPriceMin}
                  onChange={(event) => setMarketPriceMin(event.currentTarget.value)}
                  placeholder="Desde"
                  aria-label="Precio mínimo"
                />
              </label>
              <span aria-hidden="true">—</span>
              <label>
                <span className="visually-hidden">Precio máximo</span>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={marketPriceMax}
                  onChange={(event) => setMarketPriceMax(event.currentTarget.value)}
                  placeholder="Hasta"
                  aria-label="Precio máximo"
                />
              </label>
            </fieldset>
            <label className="filter-field">
              <span>Stock disponible</span>
              <select
                value={marketStockFilter}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  if (value === "all" || value === "single" || value === "multiple") setMarketStockFilter(value);
                }}
                aria-label="Filtrar por cantidad de stock"
              >
                <option value="all">Cualquier cantidad</option>
                <option value="single">1 unidad</option>
                <option value="multiple">2 o más unidades</option>
              </select>
            </label>
            {cardTypeLookupStatus === "error" && (
              <span className="card-type-status" role="status">No se pudieron consultar algunos tipos.</span>
            )}
          </div>
          <div className="card-grid">
            {availableListings.map((listing, index) => (
              <article className="market-card" key={listing.id} style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}>
                <button
                  className="card-visual"
                  type="button"
                  aria-label={`Ver detalle de ${listing.code}`}
                  onClick={() => setSelectedListingId(listing.id)}
                >
                  <CardArtwork code={listing.code} imageData={listing.imageData} />
                  <span className="product-view-label">Ver carta ↗</span>
                </button>
                <div className="market-card-body">
                  <div className="card-label-row">
                    <span>{listing.id.startsWith("demo-") ? "OFERTA DEMO" : "CARTA DE COLECCIÓN"}</span>
                    <span className="available-dot">EN STOCK</span>
                  </div>
                  <h3 className="market-card-title">{listing.cardName ?? listing.code}</h3>
                  {listing.cardName && <p className="market-card-code">{listing.code}</p>}
                  <p className="seller"><span className="seller-avatar">{listing.sellerName.slice(0, 1)}</span> {listing.sellerName} <span>· {listing.stock} un.</span></p>
                  <div className="market-card-footer">
                    <strong>{pen.format(listing.price)}</strong>
                    <button className="button button-dark button-buy" onClick={() => buy(listing.id)}>
                      Comprar <span aria-hidden="true">↗</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
            {availableListings.length === 0 && (
              <div className="empty-state">
                <span>⌕</span>
                <h3>No encontramos cartas</h3>
                <p>Prueba con otro código o cambia la expansión seleccionada.</p>
                {(search || activeSeriesFilter !== "all") && (
                  <button
                    className="empty-reset"
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setSeriesFilter("all");
                    }}
                  >
                    Ver todas las cartas
                  </button>
                )}
              </div>
            )}
          </div>
        </section>
        )}

        {activePage === "inventory" && (
        <section className="inventory-section inventory-page" id="inventario">
          <div className="section-wrap inventory-wrap">
            <div className="section-heading inventory-heading">
              <div>
                <p className="eyebrow">TU ESPACIO DE COLECCIONISTA</p>
                <h2>Tu colección,<br /><em>tus reglas.</em></h2>
              </div>
              <p className="inventory-intro">
                Añade cartas una a una o carga un set completo. Ajusta stock y precio cuando quieras.
                Solo las cartas con stock mayor a cero aparecen en el mercado.
              </p>
            </div>

            {!activeUser ? (
              <div className="account-prompt">
                <div><span className="prompt-icon">+</span><div><h3>Empieza tu catálogo</h3><p>Crea una cuenta demo para registrar y administrar tus cartas.</p></div></div>
                <button className="button button-orange" onClick={() => setAuthMode("register")}>Crear cuenta gratis <span aria-hidden="true">↗</span></button>
              </div>
            ) : (
              <div className="inventory-layout">
                <div className="inventory-stats">
                  <article>
                    <div className="inventory-stat-heading"><span>CÓDIGOS</span><i aria-hidden="true">#</i></div>
                    <strong>{inventoryStats.codes}</strong><small>en tu catálogo</small>
                  </article>
                  <article>
                    <div className="inventory-stat-heading"><span>EN EL MERCADO</span><i aria-hidden="true">↗</i></div>
                    <strong>{inventoryStats.published}</strong><small>con stock disponible</small>
                  </article>
                  <article>
                    <div className="inventory-stat-heading"><span>UNIDADES</span><i aria-hidden="true">▦</i></div>
                    <strong>{inventoryStats.units}</strong><small>listas para vender</small>
                  </article>
                  <article>
                    <div className="inventory-stat-heading"><span>SIN STOCK</span><i aria-hidden="true">○</i></div>
                    <strong>{inventoryStats.drafts}</strong><small>no visibles en el mercado</small>
                  </article>
                </div>
                <div className="inventory-main">
                  <div className="inventory-toolbar">
                    <div><h3>Mi catálogo</h3><span>{inventoryListings.length} de {myListings.length} códigos</span></div>
                  </div>
                  <div className="inventory-add-panel">
                    <div className="inventory-add-heading">
                      <span className="inventory-add-icon">＋</span>
                      <div>
                        <h3>Añadir una carta</h3>
                        <p>Escribe el código y elige una sugerencia. Si no subes foto, buscamos la imagen por API.</p>
                      </div>
                    </div>
                    <div className="inventory-add-body">
                      <div className="add-card-preview" aria-live="polite">
                        {isNewCardCodeValid ? (
                          <CardArtwork code={newCardCode} imageData={newCardImagePreview} />
                        ) : (
                          <div className="add-preview-empty">
                            <span>GL</span>
                            <small>{newCardCode ? "Formato: OP17-001" : "Vista previa"}</small>
                          </div>
                        )}
                        <p>{isNewCardCodeValid ? newCardCode : "CARTA"}</p>
                      </div>
                      <div className="inventory-add-form-wrap">
                        <form className="single-add" onSubmit={addSingleCard}>
                          <div className="card-code-autocomplete">
                            <label className="add-code-field">
                              <span>Código de carta <small>Ej. OP17-001</small></span>
                              <input
                                name="code"
                                placeholder="OP17-001"
                                aria-label="Código de carta"
                                autoComplete="off"
                                role="combobox"
                                aria-autocomplete="list"
                                aria-expanded={showCardSuggestionPanel}
                                aria-controls={cardSuggestions.length > 0 ? "card-code-suggestions" : undefined}
                                aria-activedescendant={activeSuggestionIndex >= 0 ? `card-code-suggestion-${activeSuggestionIndex}` : undefined}
                                value={newCardCode}
                                onFocus={() => setSuggestionsOpen(true)}
                                onBlur={() => window.setTimeout(() => {
                                  setSuggestionsOpen(false);
                                  setActiveSuggestionIndex(-1);
                                }, 120)}
                                onKeyDown={handleCardCodeKeyDown}
                                onChange={(event) => {
                                  setNewCardCode(event.currentTarget.value.toUpperCase());
                                  setSuggestionsOpen(true);
                                  setActiveSuggestionIndex(-1);
                                }}
                              />
                            </label>
                            {showCardSuggestionPanel && (
                              <div className="card-suggestion-panel">
                                {isCardSuggestionLoading && (
                                  <p className="card-suggestion-message" role="status">
                                    Buscando cartas de {suggestionSetPrefix}…
                                  </p>
                                )}
                                {cardSetLookup?.prefix === suggestionSetPrefix && cardSetLookup.status === "error" && (
                                  <p className="card-suggestion-message" role="status">
                                    No se pudieron cargar sugerencias. Puedes ingresar el código manualmente.
                                  </p>
                                )}
                                {cardSetLookup?.prefix === suggestionSetPrefix &&
                                  cardSetLookup.status === "ready" &&
                                  cardSuggestions.length === 0 && (
                                    <p className="card-suggestion-message" role="status">
                                      No encontramos cartas similares en {suggestionSetPrefix}.
                                    </p>
                                  )}
                                {cardSuggestions.length > 0 && (
                                  <div id="card-code-suggestions" className="card-suggestion-list" role="listbox" aria-label="Sugerencias de cartas">
                                    {cardSuggestions.map((card, index) => (
                                      <button
                                        className={index === activeSuggestionIndex ? "card-suggestion card-suggestion-active" : "card-suggestion"}
                                        id={`card-code-suggestion-${index}`}
                                        type="button"
                                        role="option"
                                        aria-selected={index === activeSuggestionIndex}
                                        key={card.code}
                                        onMouseDown={(event) => event.preventDefault()}
                                        onClick={() => selectCardSuggestion(card)}
                                      >
                                        <span className="card-suggestion-art">
                                          {card.imageUrl ? (
                                            <img src={card.imageUrl} alt="" loading="lazy" />
                                          ) : (
                                            <span>{card.code.slice(-1)}</span>
                                          )}
                                        </span>
                                        <span className="card-suggestion-copy">
                                          <b>{card.code}</b>
                                          <small>{card.name}</small>
                                        </span>
                                        {card.alreadyAdded && <span className="card-suggestion-owned">En catálogo</span>}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                          <div className="add-initial-fields">
                            <label className="single-image-upload" title="Foto propia opcional, JPG, PNG o WebP de hasta 10 MB">
                              <span>{newCardImageName || "＋ Foto propia"}</span>
                              <input
                                name="image"
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                aria-label="Adjuntar foto opcional de la carta"
                                onChange={(event) => {
                                  const file = event.currentTarget.files?.[0] ?? null;
                                  setNewCardImageName(file?.name ?? "");
                                  setNewCardImageFile(file);
                                }}
                              />
                            </label>
                            <label className="add-number-field">
                              <span>Precio inicial (S/)</span>
                              <input name="price" type="number" min="0" step="0.01" defaultValue="0" aria-label="Precio inicial de la carta" />
                            </label>
                            <label className="add-number-field">
                              <span>Unidades en stock</span>
                              <input name="stock" type="number" min="0" step="1" defaultValue="0" aria-label="Stock inicial de la carta" />
                            </label>
                          </div>
                          <button className="button button-dark button-small" type="submit" disabled={isAddingCard}>
                            {isAddingCard ? "Procesando foto..." : "Agregar al catálogo"}
                          </button>
                        </form>
                        <p className="inventory-add-note">Con <b>0 unidades</b>, la carta queda en tu catálogo pero no se publica. Aparecerá en el mercado cuando tenga stock.</p>
                      </div>
                    </div>
                  </div>
                  <div className="inventory-controls">
                    <label className="inventory-search">
                      <span aria-hidden="true">⌕</span>
                      <input
                        type="search"
                        value={inventorySearch}
                        onChange={(event) => setInventorySearch(event.target.value)}
                        placeholder="Buscar por código..."
                        aria-label="Buscar en mi inventario"
                      />
                      {inventorySearch && (
                        <button
                          type="button"
                          aria-label="Limpiar búsqueda del inventario"
                          onClick={() => setInventorySearch("")}
                        >
                          ×
                        </button>
                      )}
                    </label>
                    <div className="inventory-status-filters" role="group" aria-label="Filtrar cartas por estado">
                      <button
                        className={inventoryStatusFilter === "all" ? "inventory-filter-active" : ""}
                        type="button"
                        aria-pressed={inventoryStatusFilter === "all"}
                        onClick={() => setInventoryStatusFilter("all")}
                      >
                        Todas <b>{myListings.length}</b>
                      </button>
                      <button
                        className={inventoryStatusFilter === "market" ? "inventory-filter-active" : ""}
                        type="button"
                        aria-pressed={inventoryStatusFilter === "market"}
                        onClick={() => setInventoryStatusFilter("market")}
                      >
                        En mercado <b>{inventoryStats.published}</b>
                      </button>
                      <button
                        className={inventoryStatusFilter === "draft" ? "inventory-filter-active" : ""}
                        type="button"
                        aria-pressed={inventoryStatusFilter === "draft"}
                        onClick={() => setInventoryStatusFilter("draft")}
                      >
                        Sin stock <b>{inventoryStats.drafts}</b>
                      </button>
                      <button
                        className={inventoryStatusFilter === "low" ? "inventory-filter-active" : ""}
                        type="button"
                        aria-pressed={inventoryStatusFilter === "low"}
                        onClick={() => setInventoryStatusFilter("low")}
                      >
                        Pocas unidades <b>{inventoryStats.lowStock}</b>
                      </button>
                    </div>
                  </div>
                  <div className="inventory-filter-controls" aria-label="Más filtros del inventario">
                    <label className="filter-field">
                      <span>Expansión</span>
                      <select
                        value={activeInventorySeries}
                        onChange={(event) => setInventorySeriesFilter(event.currentTarget.value)}
                        aria-label="Filtrar inventario por expansión"
                      >
                        <option value="all">Todas</option>
                        {inventorySeries.map((series) => <option key={series} value={series}>{series}</option>)}
                      </select>
                    </label>
                    <label className="filter-field">
                      <span>Tipo de carta</span>
                      <select
                        value={activeInventoryCardTypeFilter}
                        onChange={(event) => setInventoryCardTypeFilter(event.currentTarget.value)}
                        aria-label="Filtrar inventario por tipo de carta"
                        disabled={cardTypeLookupStatus === "loading" && cardTypeOptions.length === 0}
                      >
                        <option value="all">Todos los tipos</option>
                        {cardTypeOptions.map((cardType) => (
                          <option key={cardType} value={cardType}>{getCardTypeLabel(cardType)}</option>
                        ))}
                        {hasUnidentifiedCardTypes && <option value="unknown">Tipo no disponible</option>}
                        {cardTypeOptions.length === 0 && cardTypeLookupStatus === "loading" && (
                          <option value="loading" disabled>Cargando tipos…</option>
                        )}
                        {cardTypeOptions.length === 0 && cardTypeLookupStatus === "error" && (
                          <option value="error" disabled>Tipos no disponibles</option>
                        )}
                      </select>
                    </label>
                    <fieldset className="price-range-filter">
                      <legend>Precio (S/)</legend>
                      <label>
                        <span className="visually-hidden">Precio mínimo del inventario</span>
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={inventoryPriceMin}
                          onChange={(event) => setInventoryPriceMin(event.currentTarget.value)}
                          placeholder="Desde"
                          aria-label="Precio mínimo del inventario"
                        />
                      </label>
                      <span aria-hidden="true">—</span>
                      <label>
                        <span className="visually-hidden">Precio máximo del inventario</span>
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={inventoryPriceMax}
                          onChange={(event) => setInventoryPriceMax(event.currentTarget.value)}
                          placeholder="Hasta"
                          aria-label="Precio máximo del inventario"
                        />
                      </label>
                    </fieldset>
                    <label className="filter-field">
                      <span>Ordenar</span>
                      <select
                        value={inventorySortMode}
                        onChange={(event) => {
                          const value = event.currentTarget.value;
                          if (value === "code" || value === "price-asc" || value === "price-desc" || value === "stock-desc") setInventorySortMode(value);
                        }}
                        aria-label="Ordenar inventario"
                      >
                        <option value="code">Código</option>
                        <option value="price-asc">Menor precio</option>
                        <option value="price-desc">Mayor precio</option>
                        <option value="stock-desc">Más stock</option>
                      </select>
                    </label>
                    {hasInventoryFilters && (
                      <button
                        className="clear-filters inventory-clear-filters"
                        type="button"
                        onClick={() => {
                          setInventorySearch("");
                          setInventoryStatusFilter("all");
                          setInventorySeriesFilter("all");
                          setInventoryPriceMin("");
                          setInventoryPriceMax("");
                          setInventorySortMode("code");
                          setInventoryCardTypeFilter("all");
                        }}
                      >
                        Limpiar filtros <span aria-hidden="true">×</span>
                      </button>
                    )}
                  </div>
                  <p className="inventory-results-count" aria-live="polite">
                    Mostrando <b>{inventoryListings.length}</b> de {myListings.length} cartas
                  </p>
                  {myListings.length === 0 ? (
                    <div className="inventory-empty">
                      <span>＋</span>
                      <b>Tu catálogo está vacío</b>
                      <p>Agrega una carta o carga un set completo para empezar.</p>
                    </div>
                  ) : inventoryListings.length === 0 ? (
                    <div className="inventory-empty">
                      <span>⌕</span>
                      <b>No encontramos cartas</b>
                      <p>Prueba con otros filtros o amplía el rango de precios.</p>
                      <button
                        type="button"
                        onClick={() => {
                          setInventorySearch("");
                          setInventoryStatusFilter("all");
                          setInventorySeriesFilter("all");
                          setInventoryPriceMin("");
                          setInventoryPriceMax("");
                          setInventorySortMode("code");
                          setInventoryCardTypeFilter("all");
                        }}
                      >
                        Mostrar todo el inventario
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="inventory-list-head" aria-hidden="true">
                        <span>CARTA</span><span>PRECIO</span><span>STOCK</span><span>ESTADO</span>
                      </div>
                      <div className="inventory-list">
                        {inventoryListings.map((listing) => (
                          <div
                            className={listing.id === recentlyAddedListingId ? "inventory-row inventory-row-added" : "inventory-row"}
                            key={listing.id}
                          >
                            <div className="inventory-code">
                              <CardArtwork code={listing.code} imageData={listing.imageData} compact />
                              <div className="inventory-code-info">
                                <b>{listing.code}</b>
                                <label className="photo-upload">
                                  <span>{listing.imageData ? "Cambiar foto" : "Subir foto"}</span>
                                  <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    aria-label={`${listing.imageData ? "Cambiar" : "Subir"} foto de ${listing.code}`}
                                    onChange={(event) => {
                                      const file = event.currentTarget.files?.[0];
                                      event.currentTarget.value = "";
                                      if (file) void uploadCardImage(listing.id, file);
                                    }}
                                  />
                                </label>
                              </div>
                            </div>
                            <label>Precio <span className="input-prefix">S/</span><input aria-label={`Precio de ${listing.code}`} type="number" min="0" step="0.5" value={listing.price} onChange={(event) => updateListing(listing.id, "price", event.target.value)} /></label>
                            <label>Stock <input aria-label={`Stock de ${listing.code}`} type="number" min="0" step="1" value={listing.stock} onChange={(event) => updateListing(listing.id, "stock", event.target.value)} /></label>
                            <span className={listing.stock > 0 ? "status-live" : "status-draft"}>
                              <i />{listing.stock > 0 ? "En mercado" : "Sin stock"}
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                <aside className="bulk-panel">
                  <div className="bulk-icon">↗</div>
                  <p className="eyebrow">CARGA RÁPIDA</p>
                  <h3>Un set entero,<br /><em>de una vez.</em></h3>
                  <p>Genera los códigos desde el 001 hasta el número indicado. Primero revisa cuántos faltan; todos empiezan con stock 0.</p>
                  <form onSubmit={addSet}>
                    <label htmlFor="set-prefix">Código del set</label>
                    <input id="set-prefix" value={setPrefix} onChange={(event) => setSetPrefix(event.target.value)} maxLength={4} placeholder="Ej. OP17" />
                    <label htmlFor="last-card">Último número del set</label>
                    <div className="last-number-input"><span>{setPrefix.toUpperCase() || "OP17"}-</span><input id="last-card" type="number" min="1" max="999" value={lastCardNumber} onChange={(event) => setLastCardNumber(event.target.value)} /></div>
                    <div className="bulk-preview" aria-live="polite">
                      {isBulkRangeValid ? (
                        <>
                          <strong>{bulkNewCodeCount}</strong>
                          <span>{bulkNewCodeCount === 1 ? "código nuevo por agregar" : "códigos nuevos por agregar"} hasta {bulkSetPrefix}-{String(bulkLastNumber).padStart(3, "0")}.</span>
                        </>
                      ) : (
                        <span>Ejemplo: OP17 y 120 agrega del OP17-001 al OP17-120.</span>
                      )}
                    </div>
                    <button className="button button-orange button-full" type="submit">Añadir set al catálogo <span aria-hidden="true">↗</span></button>
                  </form>
                  <div className="zero-stock-note"><span>0</span><p>Las cartas nuevas comienzan sin stock.<br /><b>No se publican hasta asignar unidades.</b></p></div>
                </aside>
              </div>
            )}
          </div>
        </section>
        )}

        {activePage === "orders" && (
          <section className="account-page section-wrap">
            <div className="account-page-heading">
              <p className="eyebrow">TU ACTIVIDAD</p>
              <h2>Mis <em>compras.</em></h2>
            </div>
            {!activeUser ? (
              <div className="account-prompt">
                <div><span className="prompt-icon">↗</span><div><h3>Inicia sesión para ver tus compras</h3><p>Tu historial demo se guarda junto a tu cuenta en este navegador.</p></div></div>
                <button className="button button-orange" onClick={() => setAuthMode("login")}>Ingresar <span aria-hidden="true">↗</span></button>
              </div>
            ) : myOrders.length === 0 ? (
              <div className="empty-state account-empty">
                <span>↗</span>
                <h3>Aún no tienes compras</h3>
                <p>Explora las cartas disponibles. Tus compras aparecerán aquí.</p>
                <button className="empty-reset" type="button" onClick={() => navigateToPage("market")}>Explorar cartas</button>
              </div>
            ) : (
              <>
                <div className="orders-filter-controls" aria-label="Filtros de compras">
                  <label className="filter-field">
                    <span>Tipo de carta</span>
                    <select
                      value={activeOrdersCardTypeFilter}
                      onChange={(event) => setOrdersCardTypeFilter(event.currentTarget.value)}
                      aria-label="Filtrar compras por tipo de carta"
                      disabled={cardTypeLookupStatus === "loading" && cardTypeOptions.length === 0}
                    >
                      <option value="all">Todos los tipos</option>
                      {cardTypeOptions.map((cardType) => (
                        <option key={cardType} value={cardType}>{getCardTypeLabel(cardType)}</option>
                      ))}
                      {hasUnidentifiedCardTypes && <option value="unknown">Tipo no disponible</option>}
                      {cardTypeOptions.length === 0 && cardTypeLookupStatus === "loading" && (
                        <option value="loading" disabled>Cargando tipos…</option>
                      )}
                      {cardTypeOptions.length === 0 && cardTypeLookupStatus === "error" && (
                        <option value="error" disabled>Tipos no disponibles</option>
                      )}
                    </select>
                  </label>
                  {hasOrdersFilters && (
                    <button className="clear-filters" type="button" onClick={() => setOrdersCardTypeFilter("all")}>
                      Limpiar filtro <span aria-hidden="true">×</span>
                    </button>
                  )}
                  {cardTypeLookupStatus === "error" && (
                    <span className="card-type-status" role="status">No se pudieron consultar algunos tipos.</span>
                  )}
                </div>
                <p className="inventory-results-count" aria-live="polite">
                  Mostrando <b>{filteredOrders.length}</b> de {myOrders.length} compras
                </p>
                {filteredOrders.length === 0 ? (
                  <div className="empty-state account-empty">
                    <span>⌕</span>
                    <h3>No hay compras de este tipo</h3>
                    <button className="empty-reset" type="button" onClick={() => setOrdersCardTypeFilter("all")}>
                      Mostrar todas las compras
                    </button>
                  </div>
                ) : (
                  <div className="orders-list">
                    {filteredOrders.map((order) => {
                      const matchingListings = store.listings.filter((listing) => listing.code === order.code);
                      const sourceListing = order.listingId
                        ? matchingListings.find((listing) => listing.id === order.listingId)
                        : matchingListings.find((listing) => listing.sellerName === order.sellerName)
                          ?? (matchingListings.length === 1 ? matchingListings[0] : undefined);
                      return (
                        <article className="purchase-row" key={order.id}>
                          <CardArtwork code={order.code} imageData={sourceListing?.imageData} compact />
                          <div><b>{order.code}</b><span>Vendedor: {order.sellerName}</span></div>
                          <time dateTime={order.createdAt}>{new Date(order.createdAt).toLocaleDateString("es-PE")}</time>
                          <strong>{pen.format(order.price)}</strong>
                        </article>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {activePage === "profile" && (
          <section className="account-page section-wrap">
            <div className="account-page-heading">
              <p className="eyebrow">CONFIGURACIÓN</p>
              <h2>Mi <em>usuario.</em></h2>
            </div>
            {!activeUser ? (
              <div className="account-prompt">
                <div><span className="prompt-icon">+</span><div><h3>Ingresa a tu cuenta</h3><p>Inicia sesión o crea una cuenta demo para configurar tu usuario.</p></div></div>
                <button className="button button-orange" onClick={() => setAuthMode("login")}>Ingresar <span aria-hidden="true">↗</span></button>
              </div>
            ) : (
              <form className="profile-form" onSubmit={updateProfile}>
                <p className="profile-help">Actualiza el nombre y correo de tu cuenta demo.</p>
                <label htmlFor="profile-name">Nombre</label>
                <input id="profile-name" name="name" required maxLength={40} defaultValue={activeUser.name} />
                <label htmlFor="profile-email">Correo electrónico</label>
                <input id="profile-email" name="email" type="email" required defaultValue={activeUser.email} />
                <p className="profile-demo-note">Esta demo no guarda contraseñas y los datos solo están en este navegador.</p>
                <button className="button button-orange" type="submit">Guardar cambios <span aria-hidden="true">↗</span></button>
              </form>
            )}
          </section>
        )}
      </main>

      <footer className="footer">
        <a className="brand brand-footer" href="#mercado" onClick={() => navigateToPage("market")}><span className="brand-mark">GL</span><span>GRAND LINE <b>MARKET</b></span></a>
        <p>Hecho para coleccionistas, en Perú <span>·</span> Precios en S/</p>
        <a className="api-credit" href="https://optcgapi.com/documentation" target="_blank" rel="noreferrer">Imágenes vía OPTCGAPI</a>
        <span className="demo-label">DEMO LOCAL</span>
      </footer>

      {notice && <div className="toast" role="status">{notice}<button onClick={() => setNotice("")} aria-label="Cerrar aviso">×</button></div>}

      {selectedListing && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelectedListingId(null);
        }}>
          <section className="card-detail-modal" role="dialog" aria-modal="true" aria-labelledby="card-detail-title">
            <button className="modal-close" onClick={() => setSelectedListingId(null)} aria-label="Cerrar">×</button>
            <div className="detail-card-visual">
              <CardArtwork code={selectedListing.code} imageData={selectedListing.imageData} large />
            </div>
            <div className="detail-card-info">
              <p className="eyebrow">CARTA DISPONIBLE</p>
              <h2 id="card-detail-title">{selectedListing.code}</h2>
              <p className="detail-seller">{selectedListing.sellerName} · {selectedListing.stock} unidades</p>
              <strong>{pen.format(selectedListing.price)}</strong>
              <button className="button button-orange" onClick={() => {
                buy(selectedListing.id);
                setSelectedListingId(null);
              }}>
                Comprar carta <span aria-hidden="true">↗</span>
              </button>
            </div>
          </section>
        </div>
      )}

      {authMode && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setAuthMode(null);
        }}>
          <section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
            <button className="modal-close" onClick={() => setAuthMode(null)} aria-label="Cerrar">×</button>
            <span className="brand-mark">GL</span>
            <p className="eyebrow">GRAND LINE MARKET</p>
            <h2 id="auth-title">{authMode === "register" ? "Únete a la tripulación." : "Qué bueno verte."}</h2>
            <p className="modal-description">Tu cuenta demo guarda el catálogo en este navegador.</p>
            <form onSubmit={authMode === "register" ? register : login}>
              {authMode === "register" && <label>Nombre<input name="name" required maxLength={40} placeholder="¿Cómo te llamas?" /></label>}
              <label>Correo electrónico<input name="email" type="email" required placeholder="tu@correo.com" /></label>
              <button className="button button-orange button-full" type="submit">
                {authMode === "register" ? "Crear cuenta demo" : "Ingresar a mi cuenta"} <span aria-hidden="true">↗</span>
              </button>
            </form>
            <p className="switch-auth">
              {authMode === "register" ? "¿Ya tienes una cuenta?" : "¿Primera vez por aquí?"}
              <button onClick={() => setAuthMode(authMode === "register" ? "login" : "register")}>
                {authMode === "register" ? "Ingresar" : "Crear cuenta"}
              </button>
            </p>
            <p className="demo-disclaimer">Demo únicamente: no usa contraseñas ni procesa pagos reales. Los datos no se comparten entre dispositivos.</p>
          </section>
        </div>
      )}
    </>
  );
}

export default App;
