// Alder Street Tool Library — page script.
//
// One page object, App.page, holds all the site's data and rules. The page's own
// buttons and forms call its methods, and site-actions.js wraps the same methods so the
// assistant and the page follow one set of rules. Every method validates its whole
// input before changing anything and returns {ok: false, reason, field} when it refuses.

const CATEGORIES = ["Power tools", "Outdoor", "Hand tools", "Craft & home"];

// Each tool: id, name, category, shelf, daily fee (cents), refundable deposit (cents),
// units on the shelf, and what comes in the box.
export const CATALOG = [
  {
    id: "drill-18v", name: "18V Cordless Drill", category: "Power tools", shelf: "A1",
    dailyFeeCents: 400, depositCents: 4000, units: 3,
    includes: "Drill, charger, two batteries and a 24-piece bit set.",
    note: "Eye protection is in the kit. Bring your own screw bits for square-drive screws.",
  },
  {
    id: "circular-saw", name: "Circular Saw", category: "Power tools", shelf: "A2",
    dailyFeeCents: 600, depositCents: 6000, units: 2,
    includes: "Saw with a 24-tooth blade, rip fence and blade wrench.",
    note: "Cuts 2x lumber at 90 degrees up to 2-1/2 in. deep.",
  },
  {
    id: "orbital-sander", name: "Random Orbital Sander", category: "Power tools", shelf: "A3",
    dailyFeeCents: 400, depositCents: 3000, units: 2,
    includes: "Sander, five 120-grit discs, five 220-grit discs and a dust bag.",
    note: "Hooks to a shop vac with a 1-1/4 in. hose.",
  },
  {
    id: "tile-saw", name: "Wet Tile Saw", category: "Power tools", shelf: "A4",
    dailyFeeCents: 900, depositCents: 8000, units: 1,
    includes: "7 in. wet tile saw with a fresh blade and a folding stand.",
    note: "Heavy: 38 lb. Bring a helper or borrow the hand truck.",
  },
  {
    id: "step-ladder", name: "6 ft Step Ladder", category: "Outdoor", shelf: "B1",
    dailyFeeCents: 300, depositCents: 2000, units: 3,
    includes: "Aluminum step ladder, rated 250 lb, with a top tray for tools.",
  },
  {
    id: "pressure-washer", name: "Electric Pressure Washer", category: "Outdoor", shelf: "D1",
    dailyFeeCents: 1200, depositCents: 10000, units: 2,
    includes: "Washer, 25 ft hose, 15-degree and 40-degree nozzles and a surface cleaner.",
    note: "Needs a garden tap and an outdoor outlet. One of the two is out on loan.",
  },
  {
    id: "hedge-trimmer", name: "Hedge Trimmer", category: "Outdoor", shelf: "D2",
    dailyFeeCents: 800, depositCents: 6000, units: 2,
    includes: "20 in. electric hedge trimmer with a 50 ft outdoor cord.",
  },
  {
    id: "bike-kit", name: "Bike Repair Kit", category: "Outdoor", shelf: "D3",
    dailyFeeCents: 200, depositCents: 1500, units: 3,
    includes: "Floor pump, patch kit, three tire levers and 8-15 mm box wrenches.",
  },
  {
    id: "shop-vac", name: "Wet/Dry Shop Vac, 6 gal", category: "Outdoor", shelf: "D4",
    dailyFeeCents: 700, depositCents: 6000, units: 2,
    includes: "6-gallon shop vac, 10 ft hose, two extension wands, brush and crevice tools.",
  },
  {
    id: "spirit-level", name: "48 in. Spirit Level", category: "Hand tools", shelf: "C1",
    dailyFeeCents: 200, depositCents: 1500, units: 3,
    includes: "48 in. aluminum box level with plumb and level vials.",
  },
  {
    id: "stud-finder", name: "Stud Finder", category: "Hand tools", shelf: "C2",
    dailyFeeCents: 200, depositCents: 1000, units: 4,
    includes: "Magnetic stud finder with a level bubble and a pencil.",
  },
  {
    id: "sewing-machine", name: "Sewing Machine", category: "Craft & home", shelf: "E1",
    dailyFeeCents: 500, depositCents: 5000, units: 2,
    includes: "Mechanical sewing machine, foot pedal, ten bobbins, needles and a seam ripper.",
    note: "Thread is not included; bring your own spool.",
  },
  {
    id: "soldering-station", name: "Soldering Station", category: "Craft & home", shelf: "E2",
    dailyFeeCents: 400, depositCents: 4000, units: 2,
    includes: "Temperature-controlled iron, stand, 40/60 solder, wick and a desoldering pump.",
  },
  {
    id: "wallpaper-steamer", name: "Wallpaper Steamer", category: "Craft & home", shelf: "E3",
    dailyFeeCents: 600, depositCents: 5000, units: 1,
    includes: "Electric steamer, 10 ft hose, two steam plates and a scraper.",
  },
];

// Facts shown on the page: hours, address, phone and the lending rules. Rendering and
// the assistant's state reader both come from here.
export const FACTS = {
  siteName: "Alder Street Tool Library",
  address: "14 Alder Street (side door, by the bike racks)",
  phone: "(555) 014-2680",
  hours: "Tue–Thu 4–8 pm · Sat 9 am–1 pm",
  maxDays: 7,
  maxPickupAheadDays: 6,
  maxToolsPerHold: 3,
  lateFeePerToolPerDayCents: 200,
  rules: [
    "Membership is free for residents 18 and over. Bring photo ID when you pick up.",
    "Loans run from 1 to 7 days. Choose a pickup date within the next 7 days.",
    "Pay the fees and the refundable deposit at the desk when you pick up. Cash or card; nothing is charged online.",
    "Deposits are refunded in full when the tool comes back. A late return costs $2.00 per tool per day, taken from the deposit.",
    "A hold can include up to 3 tools. Held tools stay on the shelf until closing on your pickup date.",
    "No delivery, no shipping, no table saws and no carpet cleaners. We do not repair tools and cannot cancel a hold online — call the desk or let it lapse.",
  ],
};

const DAY_MS = 86400000;
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function pad2(n) {
  return String(n).padStart(2, "0");
}

function todayISO() {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

function parseISO(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function isoOf(date) {
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

function addDays(iso, n) {
  const date = parseISO(iso);
  date.setUTCDate(date.getUTCDate() + n);
  return isoOf(date);
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function dayLabel(iso) {
  const date = parseISO(iso);
  return `${WEEKDAYS[date.getUTCDay()]}, ${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`;
}

function diffDays(laterISO, earlierISO) {
  return Math.round((parseISO(laterISO) - parseISO(earlierISO)) / DAY_MS);
}

function isISODate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export function fmtMoney(cents) {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}$${Math.floor(abs / 100)}.${pad2(abs % 100)}`;
}

function toolById(id) {
  return CATALOG.find((tool) => tool.id === id) || null;
}

function normalizeCode(value) {
  return String(value == null ? "" : value).trim().toUpperCase().replace(/\s+/g, "");
}

function refuse(field, reason) {
  return { ok: false, field, reason };
}

// ---------------------------------------------------------------------------
// State

const state = {
  basket: new Map(),   // tool id -> days
  version: 0,
  holds: new Map(),    // hold code -> hold record
  lastHoldCode: null,  // the hold this visitor made, so the page can show its receipt
};

const available = new Map(CATALOG.map((tool) => [tool.id, tool.units]));

function buildHold({ code, name, email, pickupDate, daysByTool, status }) {
  const items = [...daysByTool.entries()].map(([toolId, days]) => {
    const tool = toolById(toolId);
    return {
      toolId,
      name: tool.name,
      days,
      dailyFeeCents: tool.dailyFeeCents,
      depositCents: tool.depositCents,
      feeCents: tool.dailyFeeCents * days,
    };
  });
  const feeCents = items.reduce((sum, item) => sum + item.feeCents, 0);
  const depositCents = items.reduce((sum, item) => sum + item.depositCents, 0);
  const longest = Math.max(...items.map((item) => item.days));
  return {
    code,
    name,
    email,
    lastName: name.trim().split(/\s+/).pop(),
    pickupDate,
    dueDate: addDays(pickupDate, longest),
    status,
    pickedUpOn: status === "picked_up" ? pickupDate : null,
    returnedOn: null,
    items,
    feeCents,
    depositCents,
    totalCents: feeCents + depositCents,
    refundCents: null,
  };
}

// Holds already on the desk, so the look-up, the desk panel and the desk actions can be
// tried before a visitor makes their own. AS-4T9M was picked up two days ago for two
// days, so it is due today. AS-7K2D is reserved for pickup today and not collected yet.
const SAMPLE_HOLD_CODE = "AS-7K2D";

function seedHolds() {
  const pickup = addDays(todayISO(), -2);
  const seed = buildHold({
    code: "AS-4T9M",
    name: "Nia Okafor",
    email: "nia.okafor@example.com",
    pickupDate: pickup,
    daysByTool: new Map([["step-ladder", 2]]),
    status: "picked_up",
  });
  state.holds.set(seed.code, seed);
  available.set("step-ladder", available.get("step-ladder") - 1);
  const waiting = buildHold({
    code: SAMPLE_HOLD_CODE,
    name: "Marco Reyes",
    email: "marco.reyes@example.com",
    pickupDate: todayISO(),
    daysByTool: new Map([["circular-saw", 2]]),
    status: "reserved",
  });
  state.holds.set(waiting.code, waiting);
  available.set("circular-saw", available.get("circular-saw") - 1);
}

// The hold waiting at the desk, shown in getState so a reader knows which code and last
// name can be looked up today. It is a sample left by the library, not the visitor's.
function sampleHoldView() {
  const hold = state.holds.get(SAMPLE_HOLD_CODE);
  if (!hold) return null;
  return {
    code: hold.code,
    lastName: hold.lastName,
    status: hold.status,
    pickupDate: hold.pickupDate,
    note: "A sample hold waiting at the desk for pickup today, for trying the look-up and the desk actions. It is not the visitor's own hold.",
  };
}

seedHolds();

// ---------------------------------------------------------------------------
// Views (plain JSON, copies only)

function pickupDatesFrom(nowISO) {
  const dates = [];
  for (let offset = 0; offset <= FACTS.maxPickupAheadDays; offset += 1) {
    const date = addDays(nowISO, offset);
    dates.push({ date, label: dayLabel(date) });
  }
  return dates;
}

function catalogView(tool) {
  const count = available.get(tool.id);
  return {
    id: tool.id,
    name: tool.name,
    category: tool.category,
    shelf: tool.shelf,
    dailyFeeCents: tool.dailyFeeCents,
    depositCents: tool.depositCents,
    dailyFee: fmtMoney(tool.dailyFeeCents),
    deposit: fmtMoney(tool.depositCents),
    available: count,
    units: tool.units,
    availability: count > 0 ? `${count} of ${tool.units} available` : "None available",
    includes: tool.includes,
    note: tool.note || null,
  };
}

function basketView() {
  const lines = [...state.basket.entries()].map(([toolId, days]) => {
    const tool = toolById(toolId);
    const feeCents = tool.dailyFeeCents * days;
    return {
      toolId,
      name: tool.name,
      days,
      dailyFeeCents: tool.dailyFeeCents,
      depositCents: tool.depositCents,
      feeCents,
      fee: fmtMoney(feeCents),
      deposit: fmtMoney(tool.depositCents),
      available: available.get(toolId),
    };
  });
  const feeCents = lines.reduce((sum, line) => sum + line.feeCents, 0);
  const depositCents = lines.reduce((sum, line) => sum + line.depositCents, 0);
  return {
    version: state.version,
    lines,
    count: lines.length,
    feeCents,
    depositCents,
    totalCents: feeCents + depositCents,
    fee: fmtMoney(feeCents),
    deposit: fmtMoney(depositCents),
    total: fmtMoney(feeCents + depositCents),
  };
}

function holdSummaryView(hold) {
  const nightsLate = hold.status === "picked_up" ? Math.max(0, diffDays(todayISO(), hold.dueDate)) : 0;
  const lateFeeCents = hold.status === "picked_up" ? FACTS.lateFeePerToolPerDayCents * nightsLate * hold.items.length : 0;
  const refundIfReturnedCents = Math.max(0, hold.depositCents - lateFeeCents);
  return {
    code: hold.code,
    status: hold.status,
    pickupDate: hold.pickupDate,
    pickupDay: dayLabel(hold.pickupDate),
    dueDate: hold.dueDate,
    dueDay: dayLabel(hold.dueDate),
    items: hold.items.map((item) => ({ name: item.name, days: item.days, fee: fmtMoney(item.feeCents), deposit: fmtMoney(item.depositCents) })),
    feeCents: hold.feeCents,
    depositCents: hold.depositCents,
    totalCents: hold.totalCents,
    fee: fmtMoney(hold.feeCents),
    deposit: fmtMoney(hold.depositCents),
    total: fmtMoney(hold.totalCents),
    daysLate: nightsLate,
    lateFeeCents,
    lateFee: fmtMoney(lateFeeCents),
    refundIfReturnedCents,
    refundIfReturned: fmtMoney(refundIfReturnedCents),
    refunded: hold.status === "returned" ? fmtMoney(hold.refundCents) : null,
  };
}

function getState() {
  const now = todayISO();
  const dates = pickupDatesFrom(now);
  const own = state.lastHoldCode ? state.holds.get(state.lastHoldCode) : null;
  return {
    today: { date: now, label: dayLabel(now) },
    pickupDates: dates,
    pageFacts: {
      siteName: FACTS.siteName,
      address: FACTS.address,
      phone: FACTS.phone,
      hours: FACTS.hours,
      maxDays: FACTS.maxDays,
      maxToolsPerHold: FACTS.maxToolsPerHold,
      lateFeePerToolPerDay: fmtMoney(FACTS.lateFeePerToolPerDayCents),
      rules: [...FACTS.rules],
    },
    catalog: CATALOG.map(catalogView),
    categories: [...CATEGORIES],
    basket: basketView(),
    latestHold: own ? holdSummaryView(own) : null,
    sampleHold: sampleHoldView(),
  };
}

// ---------------------------------------------------------------------------
// Reads

function searchTools(args = {}) {
  const query = String(args.query == null ? "" : args.query).trim().toLowerCase();
  const category = args.category == null ? "" : String(args.category);
  const availableOnly = Boolean(args.availableOnly);
  if (category && !CATEGORIES.includes(category)) {
    return refuse("category", `There is no category called "${category}". Choose one of: ${CATEGORIES.join(", ")}.`);
  }
  const matches = CATALOG.filter((tool) => {
    if (category && tool.category !== category) return false;
    if (availableOnly && available.get(tool.id) < 1) return false;
    if (!query) return true;
    const haystack = `${tool.name} ${tool.category} ${tool.includes} ${tool.id}`.toLowerCase();
    return query.split(/\s+/).every((word) => haystack.includes(word));
  }).map(catalogView);
  return { ok: true, count: matches.length, matches };
}

function checkDays(days) {
  if (!Number.isInteger(days) || days < 1 || days > FACTS.maxDays) {
    return refuse("days", `Loans run from 1 to ${FACTS.maxDays} days.`);
  }
  return null;
}

function checkPickupDate(pickupDate) {
  const now = todayISO();
  if (!isISODate(pickupDate)) {
    return refuse("pickupDate", `Give the pickup date as YYYY-MM-DD, from ${now} through ${addDays(now, FACTS.maxPickupAheadDays)}.`);
  }
  const offset = diffDays(pickupDate, now);
  if (offset < 0 || offset > FACTS.maxPickupAheadDays) {
    return refuse("pickupDate", `Pickup dates run from ${dayLabel(now)} through ${dayLabel(addDays(now, FACTS.maxPickupAheadDays))}.`);
  }
  return null;
}

function quoteHold(args = {}) {
  const tool = toolById(args.toolId);
  if (!tool) return refuse("toolId", "We have no tool with that id.");
  const daysError = checkDays(args.days);
  if (daysError) return daysError;
  const dateError = checkPickupDate(args.pickupDate);
  if (dateError) return dateError;
  const count = available.get(tool.id);
  if (count < 1) return refuse("toolId", `${tool.name} is out on loan right now. Check the shelf for another tool.`);
  const feeCents = tool.dailyFeeCents * args.days;
  const dueDate = addDays(args.pickupDate, args.days);
  return {
    ok: true,
    toolId: tool.id,
    name: tool.name,
    days: args.days,
    dailyFeeCents: tool.dailyFeeCents,
    dailyFee: fmtMoney(tool.dailyFeeCents),
    feeCents,
    fee: fmtMoney(feeCents),
    depositCents: tool.depositCents,
    deposit: fmtMoney(tool.depositCents),
    totalCents: feeCents + tool.depositCents,
    total: fmtMoney(feeCents + tool.depositCents),
    pickupDate: args.pickupDate,
    pickupDay: dayLabel(args.pickupDate),
    dueDate,
    dueDay: dayLabel(dueDate),
  };
}

function lookUpHold(args = {}) {
  const code = normalizeCode(args.code);
  const lastName = String(args.lastName == null ? "" : args.lastName).trim();
  if (!/^AS-[A-Z0-9]{4}$/.test(code)) {
    return refuse("code", "Enter the hold code as it appears on the receipt, like AS-4T9M.");
  }
  if (lastName.length < 2) {
    return refuse("lastName", "Enter the last name on the hold.");
  }
  const hold = state.holds.get(code);
  if (!hold || hold.lastName.toLowerCase() !== lastName.toLowerCase()) {
    return refuse("lastName", "No hold matches that code and last name. Check both, or call the desk.");
  }
  return { ok: true, hold: holdSummaryView(hold) };
}

// ---------------------------------------------------------------------------
// Writes (the visitor can undo these on the page)

function addToBasket(toolId, days) {
  const tool = toolById(toolId);
  if (!tool) return refuse("toolId", "We have no tool with that id.");
  const daysError = checkDays(days);
  if (daysError) return daysError;
  if (available.get(tool.id) < 1) {
    return refuse("toolId", `${tool.name} is out on loan right now. Check the shelf for another tool.`);
  }
  if (!state.basket.has(tool.id) && state.basket.size >= FACTS.maxToolsPerHold) {
    return refuse("toolId", `A hold can include at most ${FACTS.maxToolsPerHold} tools. Remove one to add another.`);
  }
  state.basket.set(tool.id, days);
  state.version += 1;
  return { ok: true, version: state.version, basket: basketView() };
}

function removeFromBasket(toolId) {
  if (!state.basket.has(toolId)) {
    return refuse("toolId", "That tool is not in your hold.");
  }
  state.basket.delete(toolId);
  state.version += 1;
  return { ok: true, version: state.version, basket: basketView() };
}

function setPickupDateForPage(pickupDate) {
  // No stored state: the page keeps the chosen date in its own form field.
  const dateError = checkPickupDate(pickupDate);
  if (dateError) return dateError;
  return { ok: true, pickupDate, pickupDay: dayLabel(pickupDate), dueDate: addDays(pickupDate, FACTS.maxDays) };
}

// ---------------------------------------------------------------------------
// Irreversible operations

function checkConfirmHold(input = {}) {
  // The page's own form posts "name"; the agent action posts "visitorName", so a tool
  // result's tool name can never be read as the visitor's name.
  const given = input.visitorName == null ? input.name : input.visitorName;
  const name = String(given == null ? "" : given).trim().replace(/\s+/g, " ");
  const email = String(input.email == null ? "" : input.email).trim();
  if (name.length < 2 || name.length > 80) {
    return refuse("name", "Enter the name for the hold, 2 to 80 characters.");
  }
  if (!/^[A-Za-z][A-Za-z .'-]*$/.test(name)) {
    return refuse("name", "Use letters, spaces, hyphens or apostrophes for the name.");
  }
  if (email.length < 5 || email.length > 120 || !EMAIL_RE.test(email)) {
    return refuse("email", "Enter an email address like you@example.com so we can reach you about the hold.");
  }
  if (state.basket.size === 0) {
    return refuse("basket", "Your hold is empty. Add a tool before reserving.");
  }
  const dateError = checkPickupDate(input.pickupDate);
  if (dateError) return dateError;
  for (const [toolId, days] of state.basket.entries()) {
    const tool = toolById(toolId);
    const daysError = checkDays(days);
    if (daysError) return daysError;
    if (available.get(toolId) < 1) {
      return refuse("toolId", `${tool.name} went out on loan while it was in your hold. Remove it and pick another tool.`);
    }
  }
  if (!Number.isInteger(input.expectedVersion) || input.expectedVersion !== state.version) {
    return refuse("expectedVersion", "Your hold changed since it was read. Read the hold again and confirm from there.");
  }
  const basket = basketView();
  if (!Number.isInteger(input.expectedTotalCents) || input.expectedTotalCents !== basket.totalCents) {
    return refuse("expectedTotalCents", `The total is ${basket.total}, not the amount that was quoted. Read the hold again.`);
  }
  return {
    ok: true,
    name,
    email,
    pickupDate: input.pickupDate,
    pickupDay: dayLabel(input.pickupDate),
    version: state.version,
    feeCents: basket.feeCents,
    depositCents: basket.depositCents,
    totalCents: basket.totalCents,
    fee: basket.fee,
    deposit: basket.deposit,
    total: basket.total,
    lines: basket.lines.map((line) => ({ name: line.name, days: line.days, fee: line.fee, deposit: line.deposit })),
  };
}

function newHoldCode() {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    let code = "AS-";
    for (let i = 0; i < 4; i += 1) {
      code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    }
    if (!state.holds.has(code)) return code;
  }
  throw new Error("Could not create a hold code.");
}

function confirmHold(input = {}) {
  const check = checkConfirmHold(input);
  if (!check.ok) return check;
  const code = newHoldCode();
  const daysByTool = new Map(state.basket.entries());
  const hold = buildHold({
    code,
    name: check.name,
    email: check.email,
    pickupDate: check.pickupDate,
    daysByTool,
    status: "reserved",
  });
  for (const toolId of daysByTool.keys()) {
    available.set(toolId, available.get(toolId) - 1);
  }
  state.holds.set(code, hold);
  state.lastHoldCode = code;
  state.basket = new Map();
  state.version += 1;
  return { ok: true, hold: holdSummaryView(hold), basket: basketView() };
}

function findHoldByCode(code) {
  const normalized = normalizeCode(code);
  if (!/^AS-[A-Z0-9]{4}$/.test(normalized)) {
    return { error: refuse("code", "Enter the hold code as it appears on the receipt, like AS-4T9M.") };
  }
  const hold = state.holds.get(normalized);
  if (!hold) {
    return { error: refuse("code", `No hold has the code ${normalized}. Check it against the receipt.`) };
  }
  return { normalized, hold };
}

function checkMarkPickedUp(code) {
  const found = findHoldByCode(code);
  if (found.error) return found.error;
  const { hold } = found;
  if (hold.status === "picked_up") {
    return refuse("code", `Hold ${hold.code} was already picked up on ${dayLabel(hold.pickedUpOn)}.`);
  }
  if (hold.status === "returned") {
    return refuse("code", `Hold ${hold.code} was already returned.`);
  }
  return { ok: true, code: hold.code, status: hold.status, pickupDate: hold.pickupDate, dueDate: hold.dueDate, dueDay: dayLabel(hold.dueDate) };
}

function markPickedUp(code) {
  const check = checkMarkPickedUp(code);
  if (!check.ok) return check;
  const hold = state.holds.get(check.code);
  hold.status = "picked_up";
  hold.pickedUpOn = todayISO();
  return { ok: true, hold: holdSummaryView(hold) };
}

function checkMarkReturned(code, expectedRefundCents) {
  const found = findHoldByCode(code);
  if (found.error) return found.error;
  const { hold } = found;
  if (hold.status === "reserved") {
    return refuse("code", `Hold ${hold.code} has not been picked up yet. Mark it picked up first.`);
  }
  if (hold.status === "returned") {
    return refuse("code", `Hold ${hold.code} was already returned on ${dayLabel(hold.returnedOn)}.`);
  }
  const summary = holdSummaryView(hold);
  if (expectedRefundCents != null && expectedRefundCents !== summary.refundIfReturnedCents) {
    return refuse(
      "expectedRefundCents",
      `The refund is ${summary.refundIfReturned}, not the amount that was quoted. Read the hold again before returning it.`,
    );
  }
  return {
    ok: true,
    code: hold.code,
    status: hold.status,
    dueDate: hold.dueDate,
    dueDay: summary.dueDay,
    daysLate: summary.daysLate,
    lateFeeCents: summary.lateFeeCents,
    lateFee: summary.lateFee,
    depositCents: hold.depositCents,
    deposit: fmtMoney(hold.depositCents),
    refundCents: summary.refundIfReturnedCents,
    refund: summary.refundIfReturned,
    items: hold.items.map((item) => item.name),
  };
}

function markReturned(code, expectedRefundCents) {
  const check = checkMarkReturned(code, expectedRefundCents);
  if (!check.ok) return check;
  const hold = state.holds.get(check.code);
  hold.status = "returned";
  hold.returnedOn = todayISO();
  hold.refundCents = check.refundCents;
  for (const item of hold.items) {
    available.set(item.toolId, available.get(item.toolId) + 1);
  }
  return { ok: true, hold: holdSummaryView(hold), refundCents: check.refundCents, refund: check.refund };
}

// ---------------------------------------------------------------------------
// Page object

export const App = {
  page: {
    catalogIds: () => CATALOG.map((tool) => tool.id),
    categories: () => [...CATEGORIES],
    getState,
    searchTools,
    quoteHold,
    lookUpHold,
    addToBasket,
    removeFromBasket,
    setPickupDate: setPickupDateForPage,
    checkConfirmHold,
    confirmHold,
    checkMarkPickedUp,
    markPickedUp,
    checkMarkReturned,
    markReturned,
  },
};

// ---------------------------------------------------------------------------
// Page UI (browser and the Node test stand-in)

const ui = {
  role: "borrower",
  search: "",
  category: "",
  lastRefusal: "",
};

function byId(id) {
  return document.getElementById(id);
}

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function showMessage(id, message) {
  const node = byId(id);
  node.textContent = message || "";
  node.hidden = !message;
}

function renderFacts() {
  byId("hours-line").textContent = FACTS.hours;
  const list = byId("rules-list");
  list.replaceChildren(...FACTS.rules.map((rule) => make("li", null, rule)));
  const filter = byId("category-filter");
  const allOption = make("option", null, "All categories");
  allOption.value = "";
  filter.replaceChildren(
    allOption,
    ...CATEGORIES.map((category) => {
      const option = make("option", null, category);
      option.value = category;
      return option;
    }),
  );
  const pickup = byId("hold-pickup");
  pickup.replaceChildren(
    ...pickupDatesFrom(todayISO()).map((entry) => {
      const option = make("option", null, entry.label);
      option.value = entry.date;
      return option;
    }),
  );
}

function renderCatalog() {
  const result = searchTools({ query: ui.search, category: ui.category });
  const matches = result.ok ? result.matches : [];
  byId("catalog-count").textContent = `${matches.length} of ${CATALOG.length} tools shown`;
  const container = byId("catalog");
  const cards = matches.map((tool) => {
    const card = make("article", "card");
    const top = make("div", "card-top");
    top.appendChild(make("h3", null, tool.name));
    top.appendChild(make("span", "shelf", `Shelf ${tool.shelf}`));
    card.appendChild(top);
    card.appendChild(make("p", "meta", `${tool.category} · ${tool.availability}`));
    card.appendChild(make("p", "includes", tool.includes));
    const priceRow = make("div", "price-row");
    priceRow.appendChild(make("span", "fee", `${tool.dailyFee}/day`));
    priceRow.appendChild(make("span", "deposit", `+ ${tool.deposit} deposit`));
    card.appendChild(priceRow);
    const foot = make("div", "card-foot");
    const daysSelect = make("select");
    daysSelect.setAttribute("aria-label", `Days for ${tool.name}`);
    for (let d = 1; d <= FACTS.maxDays; d += 1) {
      const option = make("option", null, d === 1 ? "1 day" : `${d} days`);
      option.value = String(d);
      daysSelect.appendChild(option);
    }
    daysSelect.value = "3";
    const addButton = make("button", "small", "Add to hold");
    addButton.setAttribute("type", "button");
    addButton.disabled = tool.available < 1;
    addButton.addEventListener("click", () => {
      const result = App.page.addToBasket(tool.id, Number(daysSelect.value));
      showMessage("catalog-note", result.ok ? "" : result.reason);
      renderBasket();
    });
    foot.appendChild(daysSelect);
    foot.appendChild(addButton);
    card.appendChild(foot);
    return card;
  });
  container.replaceChildren(...cards);
}

function renderBasket() {
  const basket = basketView();
  byId("basket-empty").hidden = basket.lines.length > 0;
  const linesNode = byId("basket-lines");
  const rows = basket.lines.map((line) => {
    const row = make("div", "hold-line");
    row.appendChild(make("span", "t", line.name));
    row.appendChild(make("span", "sub", `${line.days} ${line.days === 1 ? "day" : "days"} · fee ${line.fee} · deposit ${line.deposit}`));
    const remove = make("button", "small", "Remove");
    remove.setAttribute("type", "button");
    remove.addEventListener("click", () => {
      App.page.removeFromBasket(line.toolId);
      showMessage("catalog-note", "");
      renderBasket();
    });
    row.appendChild(remove);
    return row;
  });
  linesNode.replaceChildren(...rows);
  byId("basket-fee").textContent = basket.fee;
  byId("basket-deposit").textContent = basket.deposit;
  byId("basket-total").textContent = basket.total;
  byId("hold-submit").disabled = basket.lines.length === 0;
}

function renderPickupOptions() {
  const select = byId("hold-pickup");
  const wanted = select.value;
  const dates = pickupDatesFrom(todayISO());
  if (select.children.length !== dates.length) {
    select.replaceChildren(
      ...dates.map((entry) => {
        const option = make("option", null, entry.label);
        option.value = entry.date;
        return option;
      }),
    );
  }
  if (wanted && dates.some((entry) => entry.date === wanted)) {
    select.value = wanted;
  } else if (!select.value) {
    select.value = dates[0].date;
  }
}

function renderReceipt(hold) {
  byId("receipt").hidden = false;
  byId("receipt-code").textContent = hold.code;
  const itemText = hold.items.map((item) => `${item.name} (${item.days} ${item.days === 1 ? "day" : "days"})`).join(", ");
  byId("receipt-summary").textContent =
    `${itemText}. Pick up on ${hold.pickupDay}; due back by ${hold.dueDay}. Fee ${hold.fee} plus deposit ${hold.deposit}, ${hold.total} at the desk.`;
}

function renderLookup(hold) {
  const node = byId("lookup-result");
  const card = make("div", "result-card");
  card.appendChild(make("h3", null, `Hold ${hold.code} · ${hold.status.replace("_", " ")}`));
  const list = make("ul");
  for (const item of hold.items) {
    list.appendChild(make("li", null, `${item.name} — ${item.days} ${item.days === 1 ? "day" : "days"} · fee ${item.fee} · deposit ${item.deposit}`));
  }
  card.appendChild(list);
  const kv = make("dl", "kv");
  const rows = [
    ["Pickup", hold.pickupDay],
    ["Due back", hold.dueDay],
    ["Total at pickup", `${hold.total} (fee ${hold.fee} + deposit ${hold.deposit})`],
  ];
  if (hold.status === "picked_up") {
    rows.push(["If returned today", `${hold.refundIfReturned} refund${hold.daysLate ? `, after ${hold.lateFee} late fee (${hold.daysLate} ${hold.daysLate === 1 ? "day" : "days"} late)` : ""}`]);
  }
  if (hold.status === "returned") {
    rows.push(["Refunded", hold.refunded]);
  }
  for (const [key, value] of rows) {
    kv.appendChild(make("dt", null, key));
    kv.appendChild(make("dd", null, value));
  }
  card.appendChild(kv);
  node.replaceChildren(card);
}

function renderDeskResult(title, lines) {
  const node = byId("desk-result");
  const card = make("div", "result-card");
  card.appendChild(make("h3", null, title));
  const list = make("ul");
  for (const text of lines) list.appendChild(make("li", null, text));
  card.appendChild(list);
  node.replaceChildren(card);
}

function setRole(role) {
  ui.role = role;
  byId("borrower-area").hidden = role === "desk";
  byId("desk-area").hidden = role !== "desk";
  const borrowerBtn = byId("role-borrower");
  const deskBtn = byId("role-desk");
  borrowerBtn.className = role === "borrower" ? "role on" : "role";
  deskBtn.className = role === "desk" ? "role on" : "role";
  borrowerBtn.setAttribute("aria-pressed", String(role === "borrower"));
  deskBtn.setAttribute("aria-pressed", String(role === "desk"));
}

function onHoldSubmit(event) {
  if (event && event.preventDefault) event.preventDefault();
  const nameNode = byId("hold-name");
  const emailNode = byId("hold-email");
  const pickupNode = byId("hold-pickup");
  const basket = basketView();
  const result = App.page.confirmHold({
    name: nameNode.value,
    email: emailNode.value,
    pickupDate: pickupNode.value,
    expectedVersion: basket.version,
    expectedTotalCents: basket.totalCents,
  });
  if (!result.ok) {
    showMessage("hold-error", result.reason);
    const fields = { name: nameNode, email: emailNode, pickupDate: pickupNode };
    if (fields[result.field]) fields[result.field].focus();
    return;
  }
  showMessage("hold-error", "");
  renderReceipt(result.hold);
  renderBasket();
  renderCatalog();
  nameNode.value = "";
  emailNode.value = "";
}

function onLookup() {
  const result = App.page.lookUpHold({ code: byId("lookup-code").value, lastName: byId("lookup-last").value });
  const node = byId("lookup-result");
  if (!result.ok) {
    showMessage("lookup-error", result.reason);
    node.replaceChildren();
    return;
  }
  showMessage("lookup-error", "");
  renderLookup(result.hold);
}

function onDeskPickup() {
  const result = App.page.markPickedUp(byId("desk-code").value);
  if (!result.ok) {
    showMessage("desk-error", result.reason);
    return;
  }
  showMessage("desk-error", "");
  renderDeskResult(`Hold ${result.hold.code} picked up`, [
    `Due back by ${result.hold.dueDay}. Total paid at pickup: ${result.hold.total} (fee ${result.hold.fee} + deposit ${result.hold.deposit}).`,
  ]);
}

function onDeskReturn() {
  const code = byId("desk-code").value;
  const check = App.page.checkMarkReturned(code);
  if (!check.ok) {
    showMessage("desk-error", check.reason);
    return;
  }
  const result = App.page.markReturned(code, check.refundCents);
  if (!result.ok) {
    showMessage("desk-error", result.reason);
    return;
  }
  showMessage("desk-error", "");
  const lines = [`Deposit ${result.hold.deposit}, refund ${result.hold.refunded}.`];
  if (result.hold.daysLate > 0) {
    lines.push(`Returned ${result.hold.daysLate} ${result.hold.daysLate === 1 ? "day" : "days"} late: late fee ${result.hold.lateFee} (${result.hold.items.length} × ${fmtMoney(FACTS.lateFeePerToolPerDayCents)} per day).`);
  } else {
    lines.push("On time: full deposit refunded.");
  }
  lines.push(`Back on the shelf: ${result.hold.items.map((item) => item.name).join(", ")}.`);
  renderDeskResult(`Hold ${result.hold.code} returned`, lines);
  renderCatalog();
}

function init() {
  renderFacts();
  renderBasket();
  renderPickupOptions();
  renderCatalog();
  byId("role-borrower").addEventListener("click", () => setRole("borrower"));
  byId("role-desk").addEventListener("click", () => setRole("desk"));
  byId("search-btn").addEventListener("click", () => {
    ui.search = byId("search-input").value;
    ui.category = byId("category-filter").value;
    renderCatalog();
  });
  byId("category-filter").addEventListener("change", () => {
    ui.search = byId("search-input").value;
    ui.category = byId("category-filter").value;
    renderCatalog();
  });
  byId("search-input").addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      ui.search = byId("search-input").value;
      ui.category = byId("category-filter").value;
      renderCatalog();
    }
  });
  byId("hold-form").addEventListener("submit", onHoldSubmit);
  byId("lookup-btn").addEventListener("click", onLookup);
  byId("desk-pickup-btn").addEventListener("click", onDeskPickup);
  byId("desk-return-btn").addEventListener("click", onDeskReturn);
  setRole("borrower");
}

// The action bridge loads this module in a frame with no tool page (bridge/action-bridge.html),
// so only start the page UI when the page's own form is there.
if (typeof document !== "undefined" && document.getElementById("hold-form")) {
  init();
}
