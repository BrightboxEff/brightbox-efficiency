const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
export const dayMonth = (iso: string) => { const [, m, d] = iso.split("-").map(Number); return `${d} ${MONTHS[m - 1]}`; };
export const fullDate = (iso: string) => `${dayMonth(iso)} ${iso.slice(0, 4)}`;
export const pounds = (n: number, places = n < 20 && n > 0 ? 2 : 0) =>
  "£" + n.toLocaleString("en-GB", { minimumFractionDigits: places, maximumFractionDigits: places });
export const units = (n: number) => `${Math.round(n).toLocaleString("en-GB")} kWh`;
