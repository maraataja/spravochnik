export { cn } from "cn";

export function pluralize(n: number, forms: [string, string, string]): string {
  const m10 = n % 10,
    m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return forms[0];
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return forms[1];
  return forms[2];
}

export const lessonsWord = (n: number) =>
  `${n} ${pluralize(n, ["урок", "урока", "уроков"])}`;
export const minutesWord = (n: number) =>
  `${n} ${pluralize(n, ["минута", "минуты", "минут"])}`;
