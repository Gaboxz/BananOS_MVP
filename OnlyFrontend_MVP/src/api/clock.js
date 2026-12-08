// =====================================================================
// RELOJ DE LA APLICACIÓN (src/api/clock.js)
// En producción getNow() devolvería la hora real del servidor.
// En la demo la hora se puede simular para probar las reglas de corte,
// tardío, etc. El selector de hora del "modo demo" escribe aquí.
// =====================================================================

// Fechas fijas del demo (ISO). Hoy / mañana / pasado mañana.
const DEMO_HOY = '2026-11-30';          // lunes 30-11
const DEMO_MANANA = '2026-12-01';       // martes 01-12
const DEMO_PASADO = '2026-12-02';       // miércoles 02-12

// Hora de corte diario (minutos desde medianoche). 16:30.
const CORTE_MIN = 16 * 60 + 30;

// Estado simulado del reloj: fecha de "hoy" y minutos del día.
// Arranca el lunes a las 15:56 (antes del corte), como el demo original.
const clock = {
  fecha: DEMO_HOY,
  min: 15 * 60 + 56,
};

// --- API pública ---------------------------------------------------

// Fecha ISO de "hoy" según el reloj (simulado en demo).
function getToday() {
  return clock.fecha;
}

// Minutos transcurridos del día actual (0..1439).
function getNowMinutes() {
  return clock.min;
}

// Hora actual como "HH:MM".
function getNow() {
  const h = String(Math.floor(clock.min / 60)).padStart(2, '0');
  const m = String(clock.min % 60).padStart(2, '0');
  return `${h}:${m}`;
}

// ¿Ya pasó el corte de las 16:30? A las 16:30 exactas todavía entra en la base (≤ 16:30);
// es tardío desde las 16:31 (Control 4, DEF-01).
function pastCutoff() {
  return clock.min > CORTE_MIN;
}

// Simular la hora (modo demo). Acepta "HH:MM".
function setNow(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number);
  if (!Number.isNaN(h) && !Number.isNaN(m)) clock.min = h * 60 + m;
}

// Fecha ISO de "mañana" relativa a hoy, dentro de los 3 días del demo.
function tomorrow(fromISO = getToday()) {
  const seq = [DEMO_HOY, DEMO_MANANA, DEMO_PASADO];
  const i = seq.indexOf(fromISO);
  return i >= 0 && i < seq.length - 1 ? seq[i + 1] : DEMO_MANANA;
}

// Simular el día de "hoy" (modo demo). Solo acepta los 3 días del demo.
function setToday(iso) {
  if ([DEMO_HOY, DEMO_MANANA, DEMO_PASADO].includes(iso)) clock.fecha = iso;
}

// Fecha ISO del día anterior dentro de los 3 días del demo (o null si no hay).
function yesterday(fromISO = getToday()) {
  const seq = [DEMO_HOY, DEMO_MANANA, DEMO_PASADO];
  const i = seq.indexOf(fromISO);
  return i > 0 ? seq[i - 1] : null;
}

export {
  DEMO_HOY, DEMO_MANANA, DEMO_PASADO, CORTE_MIN,
  getToday, getNow, getNowMinutes, pastCutoff, setNow, setToday, tomorrow, yesterday,
};
