export const brands = {
  youtubemusic: ["YouTube Music", "#fff", 0.84, -9],
  chatgpt: ["ChatGPT", "#fff", 0.78, 8],
  claude: ["Claude", "#d97757", 0.73, -7],
  snapchat: ["Snapchat", "#fffc00", 0.80, 7],
  telegram: ["Telegram", "#fff", 0.85, -7],
} as const;
export type Brand = keyof typeof brands;
export interface Subscription {
  id: string;
  brand: Brand;
  name: string;
  paise: number;
  start: string; // A local calendar date, never converted through UTC
  cycle: "monthly" | "yearly";
}
export type Renewal = Subscription & { day: number };
export const january = 2027 * 12;
export const months = "January February March April May June July August September October November December".split(" ");
export const weekdays = "Mon Tue Wed Thu Fri Sat Sun".split(" ");
export const monthName = (month: number) => months[month % 12];
export const year = (month: number) => Math.floor(month / 12);
const inr = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", trailingZeroDisplay: "stripIfInteger",
});
export const price = (paise: number) => inr.format(paise / 100);
export const dateOf = (month: number, day: number) => new Date(year(month), month % 12, day, 12);
export const daysIn = (month: number) => dateOf(month + 1, 0).getDate();
export function isoDate(month: number, day: number) {
  return [year(month), month % 12 + 1, day].map(n => String(n).padStart(2, "0")).join("-");
}
export function formattedDate(month: number, day: number, full = false) {
  return dateOf(month, day).toLocaleDateString("en-US", {
    weekday: "long", month: full ? "long" : "short", day: "numeric",
    year: full ? "numeric" : undefined,
  });
}
export function renewals(items: Subscription[], month: number): Renewal[] {
  const last = daysIn(month);
  return items.flatMap(item => {
    const [y, m, d] = item.start.split("-").map(Number);
    const elapsed = month - (y * 12 + m - 1);
    if (elapsed < 0 || (item.cycle === "yearly" && elapsed % 12)) return [];
    return [{ ...item, day: Math.min(d, last) }];
  }).sort((a,b) => a.day - b.day);
}
export function calendarGrid(month: number, items: Renewal[]) {
  const offset = (dateOf(month, 1).getDay() + 6) % 7;
  const last = daysIn(month);
  const rows = Math.ceil((offset + last) / 7);
  const cells = Array.from({ length: rows * 7 }, (_, index) => {
    const day = index - offset + 1;
    const outside = day < 1 ? -1 : day > last ? 1 : 0;
    return { day: outside ? dateOf(month, day).getDate() : day, outside,
      group: items.filter(item => item.day === day) };
  });
  return { rows, cells };
}
function monthly(brand: Brand, rupees: number, day: number): Subscription {
  return { id: brand, name: brands[brand][0], brand, paise: rupees * 100,
    start: isoDate(january - 12, day), cycle: "monthly" };
}
export const demo = [
  monthly("youtubemusic", 89, 2),
  monthly("chatgpt", 499, 6),
  monthly("claude", 1999, 18),
  monthly("snapchat", 99, 21),
  monthly("telegram", 399, 24),
];
export function validSubscription(item: Subscription) {
  return item && typeof item.id === "string" && Object.hasOwn(brands, item.brand)
    && typeof item.name === "string" && item.name.trim() && Number.isSafeInteger(item.paise)
    && item.paise > 0 && /^\d{4}-\d\d-\d\d$/.test(item.start)
    && (item.cycle === "monthly" || item.cycle === "yearly");
}
