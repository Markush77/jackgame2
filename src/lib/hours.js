// Horarios del local evaluados estrictamente en America/Montevideo
export const TZ = 'America/Montevideo'
// 0=Domingo ... 6=Sábado ; minutos desde medianoche
export const SCHEDULE = {
  0: [13 * 60, 21 * 60],
  1: [9 * 60, 20 * 60], 2: [9 * 60, 20 * 60], 3: [9 * 60, 20 * 60], 4: [9 * 60, 20 * 60], 5: [9 * 60, 20 * 60],
  6: [9 * 60, 19 * 60],
}
export const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
export const HOURS_TEXT = [
  { days: 'Lunes a Viernes', hours: '09:00 a 20:00 hrs' },
  { days: 'Sábado', hours: '09:00 a 19:00 hrs' },
  { days: 'Domingo', hours: '13:00 a 21:00 hrs' },
]
const WD = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }

export function nowInMontevideo(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(date).map((p) => [p.type, p.value]),
  )
  return { day: WD[parts.weekday], minutes: Number(parts.hour) * 60 + Number(parts.minute) }
}

const fmt = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

export function storeStatus(date = new Date()) {
  const { day, minutes } = nowInMontevideo(date)
  const [o, c] = SCHEDULE[day]
  if (minutes >= o && minutes < c) return { open: true, label: 'Abierto ahora', detail: `Cierra a las ${fmt(c)}` }
  if (minutes < o) return { open: false, label: 'Cerrado', detail: `Abre hoy a las ${fmt(o)}` }
  const next = (day + 1) % 7
  return { open: false, label: 'Cerrado', detail: `Abre ${next === (day + 1) % 7 ? 'mañana' : DAY_NAMES[next]} a las ${fmt(SCHEDULE[next][0])}` }
}
