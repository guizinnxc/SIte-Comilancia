const DEFAULT_TIME_ZONE = "America/Sao_Paulo";

function split(time: string): [number, number] {
  const [hour = 0, minute = 0] = time.split(":").map(Number);
  return [hour, minute];
}

/* "16:00" vira "16h"; "11:30" vira "11h30". */
function formatHour(time: string) {
  const [hour, minute] = split(time);
  return minute ? `${hour}h${String(minute).padStart(2, "0")}` : `${hour}h`;
}

function toMinutes(time: string) {
  const [hour, minute] = split(time);
  return hour * 60 + minute;
}

/* Minutos desde a meia-noite no fuso informado, independente do fuso do aparelho. */
function minutesInZone(now: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const hour = Number(parts.find((part) => part.type === "hour")?.value);
  const minute = Number(parts.find((part) => part.type === "minute")?.value);
  return hour * 60 + minute;
}

/* Aberto de opensAt (inclusive) até closesAt (exclusive), no horário de São Paulo por padrão. */
export function getOpenStatus(
  now: Date,
  hours: { opensAt: string; closesAt: string },
  timeZone: string = DEFAULT_TIME_ZONE,
): { open: boolean; label: string } {
  const current = minutesInZone(now, timeZone);
  const opens = toMinutes(hours.opensAt);
  const closes = toMinutes(hours.closesAt);
  // Horário que vira a meia-noite (ex.: 18:00 às 01:00): aberto depois da abertura ou antes do fechamento.
  const open = closes > opens ? current >= opens && current < closes : current >= opens || current < closes;
  return open
    ? { open, label: `Aberto agora · até ${formatHour(hours.closesAt)}` }
    : { open, label: `Fechado agora · abre às ${formatHour(hours.opensAt)}` };
}
