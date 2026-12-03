import { parsePrice } from './priceUtils.js';

const ABBREV_REGEX = /\b(Av|Bv|Pje|Gral|Ing|Arq|Dr|Dra|Sr|Sra|Nro|aprox|ej|hs|tel|urb)\.\s+/gi;
const BULLET_LINE_REGEX = /^\s*[-*•✔✔️]+\s*/;
const MAX_IG_CAPTION_CHARS = 2200;

/**
 * Formatea el precio del caption para Feed según la operación:
 * - Alquiler: en pesos con emoji 💲 (ej. `💲 2.500.000`).
 * - Venta u otras operaciones: en dólares con emoji 💲 y aclaración USD (ej. `💲 USD 150.000`).
 * - Sin monto informado: `💲 Consultar`.
 */
export function formatFeedCaptionPrice(property) {
  const isRental = String(property?.operation || '').toLowerCase() === 'alquiler';
  const { numericPrice } = parsePrice(property?.price);

  if (!numericPrice) {
    return '💲 Consultar';
  }

  const formatted = numericPrice.toLocaleString('es-AR');
  return isRental ? `💲 ${formatted}` : `💲 USD ${formatted}`;
}

/**
 * Construye la primera viñeta física unida por `|` sin emojis redundantes.
 */
function buildSpecsLine(property) {
  const parts = [];

  if (property?.covered_area > 0) {
    parts.push(`${Number(property.covered_area).toLocaleString('es-AR')} m² cub`);
  } else if (property?.square_feet > 0) {
    const sqft = Number(property.square_feet);
    if (sqft >= 10000) {
      const has = sqft / 10000;
      parts.push(`${has.toFixed(has % 1 === 0 ? 0 : 1)} has`);
    } else {
      parts.push(`${sqft.toLocaleString('es-AR')} m²`);
    }
  }

  if (property?.beds > 0) {
    parts.push(`${property.beds} ${property.beds === 1 ? 'Dormitorio' : 'Dormitorios'}`);
  }

  if (property?.baths > 0) {
    parts.push(`${property.baths} ${property.baths === 1 ? 'Baño' : 'Baños'}`);
  }

  if (property?.garage > 0) {
    parts.push(`${property.garage} ${property.garage === 1 ? 'Cochera' : 'Cocheras'}`);
  }

  return parts.join(' | ');
}

/**
 * Divide la descripción en puntos breves y legibles respetando números con punto de miles
 * (ej. `$2.500.000`), abreviaturas comunes (`Av.`, `Ing.`) y signos sin usar lookbehind.
 */
export function extractDescriptionBullets(property, maxBullets = 30, maxChars = 1800) {
  const rawDesc = (property?.description || '').trim();
  const normalizedItems = [
    ...(property?.normalizedDescription?.highlights || []),
    ...(property?.normalizedDescription?.detalles || []),
  ]
    .map((s) => String(s || '').trim())
    .filter(Boolean);

  let candidates = [];

  if (rawDesc) {
    // Proteger abreviaturas comunes para no cortar en puntos internos (ej. "Av. San Martín")
    const protectedText = rawDesc.replace(ABBREV_REGEX, (m) => m.replace('.', '__DOT__'));
    const lines = protectedText
      .split(/\r?\n+/)
      .flatMap((line) =>
        line
          .replace(/([.!?]+)\s+(?=[A-ZÁÉÍÓÚÑ¿¡])/g, '$1\n')
          .split('\n')
      )
      .map((s) =>
        s
          .replace(/__DOT__/g, '.')
          .replace(/^[\s\-*•✔✔️]+/, '')
          .replace(/\s+/g, ' ')
          .trim()
      )
      .filter((s) => s.length >= 2);

    candidates = lines;
  } else if (normalizedItems.length > 0) {
    candidates = normalizedItems;
  }

  const bullets = [];
  let charCount = 0;

  for (const item of candidates) {
    if (bullets.length >= maxBullets) break;
    if (bullets.length > 0 && charCount + item.length > maxChars) break;
    const text =
      item.length > maxChars
        ? item.slice(0, maxChars).replace(/\s+\S*$/, '').trimEnd() + '...'
        : item;
    bullets.push(text);
    charCount += text.length;
  }

  return bullets;
}

function truncateCaptionBlock(text, maxChars) {
  if (!text || maxChars <= 0) return '';
  if (text.length <= maxChars) return text;
  if (maxChars <= 1) return text.slice(0, maxChars);

  const sliced = text.slice(0, maxChars - 1);
  const lastBreak = Math.max(sliced.lastIndexOf('\n'), sliced.lastIndexOf(' '));
  const cut = lastBreak > maxChars * 0.6 ? sliced.slice(0, lastBreak) : sliced;
  return cut.trimEnd() + '…';
}

/**
 * Formatea la descripción completa para el caption del Feed respetando el formato natural:
 * - Párrafos narrativos e introducciones (ej. "...tales como:") se conservan sin `✔️`.
 * - Líneas con viñeta (`-`, `*`, `•`, `✔`, `✔️`) se unifican con `✔️`.
 * - Si no hay `description`, usa `normalizedDescription` como lista `✔️`.
 * - Respeta el límite total de Instagram (2.200 caracteres) sin truncar arbitrariamente.
 */
function formatFeedDescription(property, maxChars) {
  if (maxChars <= 0) return '';

  const rawDesc = (property?.description || '').replace(/\r\n?/g, '\n').trim();

  if (rawDesc) {
    const formattedLines = [];
    let pendingBlankLine = false;

    for (const rawLine of rawDesc.split('\n')) {
      const normalizedSpaces = rawLine.replace(/[ \t]+/g, ' ').trim();
      if (!normalizedSpaces) {
        if (formattedLines.length > 0) pendingBlankLine = true;
        continue;
      }

      const isBullet = BULLET_LINE_REGEX.test(normalizedSpaces);
      const cleanLine = isBullet
        ? normalizedSpaces.replace(BULLET_LINE_REGEX, '').trim()
        : normalizedSpaces;

      if (cleanLine.length < 2) continue;

      if (pendingBlankLine) {
        formattedLines.push('');
        pendingBlankLine = false;
      }

      formattedLines.push(isBullet ? `✔️ ${cleanLine}` : cleanLine);
    }

    return truncateCaptionBlock(formattedLines.join('\n'), maxChars);
  }

  const fallbackBullets = extractDescriptionBullets(property, 30, maxChars).map(
    (bullet) => `✔️ ${bullet}`
  );
  return truncateCaptionBlock(fallbackBullets.join('\n'), maxChars);
}

/**
 * Genera el caption limpio para Feed de Instagram / Facebook con pocos emojis,
 * moneda diferenciada por operación (`💲` en pesos, `💲 USD` en dólares),
 * características con `✔️`, descripción completa y enlace al sitio web oficial.
 */
export function buildFeedCaption(property) {
  const title = (property?.name || property?.type || 'Propiedad').trim();
  const operation = property?.operation ? property.operation.toUpperCase() : 'DISPONIBLE';
  const endsWithOperation = new RegExp(`\\ben\\s+${operation}$`, 'i').test(title);
  const headline = endsWithOperation ? title : `${title} en ${operation}`;

  const location = [property?.location?.city, property?.location?.state].filter(Boolean).join(', ');
  const priceLine = formatFeedCaptionPrice(property);

  const specsLine = buildSpecsLine(property);
  const cityTag = property?.location?.city?.replace(/\s+/g, '') || 'Propiedades';

  const headerSections = [headline];
  if (location) headerSections.push(`📍 ${location}`);
  headerSections.push(priceLine);

  const footerSection = `🔗 Más info en www.roggeroyroma.com\n#BienesRaices #Inmobiliaria #RoggeroYRoma #${cityTag}`;

  const baseSections = [...headerSections];
  if (specsLine) {
    baseSections.push(`Características:\n\n✔️ ${specsLine}`);
  }
  baseSections.push(footerSection);

  const fixedLength = baseSections.join('\n\n').length;
  const availableForDesc = Math.max(0, MAX_IG_CAPTION_CHARS - fixedLength - 2);
  const formattedDescription = formatFeedDescription(property, availableForDesc);

  const finalSections = [...headerSections];
  if (specsLine) {
    finalSections.push(`Características:\n\n✔️ ${specsLine}`);
  }
  if (formattedDescription) {
    finalSections.push(formattedDescription);
  }
  finalSections.push(footerSection);

  return finalSections.join('\n\n');
}
