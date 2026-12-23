import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Play, Playbook, PlayerState } from '../types/playbook';

/**
 * Genera el SVG embebido en HTML para una jugada individual en el PDF.
 * Regla de Oro del Playbook: En el gráfico exportado, las líneas del equipo contrario se ocultan por completo.
 */
function renderPlaySvg(play: Play, playbookType: 'Ofensivo' | 'Defensivo'): string {
  const isOffensivePlaybook = playbookType === 'Ofensivo';
  const width = 220;
  const height = 300;

  // Escalar coordenadas del canvas estándar (aprox 360x520) al tamaño de la celda PDF (220x300)
  const scaleX = width / 360;
  const scaleY = height / 520;

  const isGoalLine = play.fieldType === 'goal_line';
  const scrimmageY = 430 * scaleY;

  // Renderizar rutas permitidas
  const routesSvg = play.players
    .filter((player) => {
      if (!player.route || !player.route.points || player.route.points.length < 2) return false;
      // Las líneas del equipo contrario se ocultan por completo
      if (isOffensivePlaybook && player.team === 'defense') return false;
      if (!isOffensivePlaybook && player.team === 'offense') return false;
      return true;
    })
    .map((player) => {
      const route = player.route!;
      const isOffense = player.team === 'offense';
      const strokeColor = player.isBall ? '#F59E0B' : isOffense ? '#00E5FF' : '#FF3366';
      const isMotion = route.tool === 'motion';

      // Transformar puntos de la ruta
      const scaledPoints = route.points.map((pt) => ({
        x: pt.x * scaleX,
        y: pt.y * scaleY,
      }));

      // Reconstruir path SVG con puntos escalados
      let pathD = `M ${scaledPoints[0].x.toFixed(1)} ${scaledPoints[0].y.toFixed(1)}`;
      for (let i = 1; i < scaledPoints.length; i++) {
        pathD += ` L ${scaledPoints[i].x.toFixed(1)} ${scaledPoints[i].y.toFixed(1)}`;
      }

      // Marcas de Stops si las tiene
      let stopsSvg = '';
      const stopRatios: number[] = Array.isArray(route.stops)
        ? route.stops
        : typeof (route.stops as any) === 'number' && (route.stops as any) > 0
        ? Array.from({ length: route.stops as any }, (_, i) => (i + 1) / ((route.stops as any) + 1))
        : [];

      if (stopRatios.length > 0 && scaledPoints.length >= 2) {
        for (const ratio of stopRatios) {
          const idx = Math.min(
            Math.floor(ratio * (scaledPoints.length - 1)),
            scaledPoints.length - 2
          );
          const p1 = scaledPoints[idx];
          const p2 = scaledPoints[idx + 1];
          const mx = p1.x + (p2.x - p1.x) * 0.5;
          const my = p1.y + (p2.y - p1.y) * 0.5;

          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const len = Math.sqrt(dx * dx + dy * dy) || 1;
          const nx = (-dy / len) * 5;
          const ny = (dx / len) * 5;

          stopsSvg += `<line x1="${(mx - nx).toFixed(1)}" y1="${(my - ny).toFixed(1)}" x2="${(mx + nx).toFixed(1)}" y2="${(my + ny).toFixed(1)}" stroke="${strokeColor}" stroke-width="2.5" />`;
        }
      }

      // Punta de flecha en el extremo final
      const last = scaledPoints[scaledPoints.length - 1];
      const prev = scaledPoints[scaledPoints.length - 2] || scaledPoints[0];
      const angle = Math.atan2(last.y - prev.y, last.x - prev.x);
      const arrowLen = 7;
      const arrowX1 = last.x - arrowLen * Math.cos(angle - Math.PI / 6);
      const arrowY1 = last.y - arrowLen * Math.sin(angle - Math.PI / 6);
      const arrowX2 = last.x - arrowLen * Math.cos(angle + Math.PI / 6);
      const arrowY2 = last.y - arrowLen * Math.sin(angle + Math.PI / 6);

      const arrowSvg = `<polygon points="${last.x.toFixed(1)},${last.y.toFixed(1)} ${arrowX1.toFixed(1)},${arrowY1.toFixed(1)} ${arrowX2.toFixed(1)},${arrowY2.toFixed(1)}" fill="${strokeColor}" />`;

      return `
        <g>
          <path d="${pathD}" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${isMotion ? 'stroke-dasharray="3,3"' : ''} />
          ${stopsSvg}
          ${arrowSvg}
        </g>
      `;
    })
    .join('');

  // Renderizar jugadores regulares (Ofensiva y Defensiva)
  const playersSvg = play.players
    .filter((player: PlayerState) => !player.isBall)
    .map((player: PlayerState) => {
      const px = player.x * scaleX;
      const py = player.y * scaleY;
      const isOffense = player.team === 'offense';
      const radius = 9;
      const circleFill = isOffense ? '#00D2FF' : '#FF416C';
      const circleStroke = isOffense ? '#007B9E' : '#B71C1C';
      const textColor = '#FFFFFF';

      let innerBadge = '';
      if (player.isQB) {
        innerBadge = `<text x="${px.toFixed(1)}" y="${(py + 3.5).toFixed(1)}" font-family="Helvetica, Arial, sans-serif" font-weight="900" font-size="7" fill="#0A192F" text-anchor="middle">QB</text>`;
      } else if (player.isRusher) {
        innerBadge = `<text x="${px.toFixed(1)}" y="${(py + 3.5).toFixed(1)}" font-family="Helvetica, Arial, sans-serif" font-weight="900" font-size="7" fill="#FFFFFF" text-anchor="middle">R</text>`;
      } else {
        const initial = (player.label || player.role).substring(0, 3);
        innerBadge = `<text x="${px.toFixed(1)}" y="${(py + 3).toFixed(1)}" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="6.5" fill="${textColor}" text-anchor="middle">${initial}</text>`;
      }

      return `
        <g>
          <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${radius}" fill="${player.isQB ? '#FFD700' : circleFill}" stroke="${circleStroke}" stroke-width="1.5" />
          ${innerBadge}
        </g>
      `;
    })
    .join('');

  // Renderizar Balón (Top Layer: siempre al final del árbol SVG con contorno blanco de alto contraste)
  const ballPlayer = play.players.find((p) => p.isBall);
  const ballSvg = ballPlayer
    ? (() => {
        const bx = ballPlayer.x * scaleX;
        const by = ballPlayer.y * scaleY;
        return `
          <g>
            <ellipse cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" rx="6.5" ry="4" fill="#654321" stroke="#FFFFFF" stroke-width="1.5" />
            <line x1="${(bx - 2).toFixed(1)}" y1="${(by - 1.5).toFixed(1)}" x2="${(bx - 2).toFixed(1)}" y2="${(by + 1.5).toFixed(1)}" stroke="#FFFFFF" stroke-width="0.8" />
            <line x1="${bx.toFixed(1)}" y1="${(by - 1.5).toFixed(1)}" x2="${bx.toFixed(1)}" y2="${(by + 1.5).toFixed(1)}" stroke="#FFFFFF" stroke-width="0.8" />
            <line x1="${(bx + 2).toFixed(1)}" y1="${(by - 1.5).toFixed(1)}" x2="${(bx + 2).toFixed(1)}" y2="${(by + 1.5).toFixed(1)}" stroke="#FFFFFF" stroke-width="0.8" />
          </g>
        `;
      })()
    : '';

  // Cancha SVG con césped sintético y marcas de yardas
  return `
    <svg viewBox="0 0 ${width} ${height}" class="play-svg" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="turfPattern" width="20" height="20" patternUnits="userSpaceOnUse">
          <rect width="20" height="20" fill="#143e22"/>
          <line x1="0" y1="0" x2="20" y2="20" stroke="#10341c" stroke-width="1" opacity="0.3"/>
        </pattern>
      </defs>
      <!-- Fondo Césped -->
      <rect width="${width}" height="${height}" fill="url(#turfPattern)" rx="4"/>
      <rect width="${width}" height="${height}" fill="none" stroke="#22543d" stroke-width="2" rx="4"/>

      ${
        isGoalLine
          ? `
        <!-- Zona de Gol (Endzone) -->
        <rect x="0" y="0" width="${width}" height="${60 * scaleY}" fill="rgba(249, 115, 22, 0.25)"/>
        <line x1="0" y1="${60 * scaleY}" x2="${width}" y2="${60 * scaleY}" stroke="#FFFFFF" stroke-width="2"/>
        <text x="${width / 2}" y="${35 * scaleY}" font-family="sans-serif" font-size="10" font-weight="bold" fill="rgba(255,255,255,0.7)" text-anchor="middle" letter-spacing="3">ENDZONE</text>
      `
          : ''
      }

      <!-- Líneas de yardas horizontales -->
      <line x1="0" y1="${height * 0.2}" x2="${width}" y2="${height * 0.2}" stroke="rgba(255,255,255,0.2)" stroke-width="1"/>
      <line x1="0" y1="${height * 0.4}" x2="${width}" y2="${height * 0.4}" stroke="rgba(255,255,255,0.2)" stroke-width="1"/>
      <line x1="0" y1="${height * 0.6}" x2="${width}" y2="${height * 0.6}" stroke="rgba(255,255,255,0.2)" stroke-width="1"/>
      <line x1="0" y1="${height * 0.8}" x2="${width}" y2="${height * 0.8}" stroke="rgba(255,255,255,0.2)" stroke-width="1"/>

      <!-- Línea de Scrimmage punteada en el tercio inferior -->
      <line x1="0" y1="${scrimmageY}" x2="${width}" y2="${scrimmageY}" stroke="#FFE600" stroke-width="1.8" stroke-dasharray="4,4"/>

      <!-- Rutas -->
      ${routesSvg}

      <!-- Jugadores -->
      ${playersSvg}

      <!-- Balón (Último elemento en SVG: Top Layer con contorno blanco) -->
      ${ballSvg}
    </svg>
  `;
}

/**
 * Exporta el playbook a PDF con cuadrícula densa 4x4 (hasta 16 jugadas por página)
 * y abre el diálogo nativo para compartir/imprimir.
 */
export async function exportPlaybookToPdf(playbook: Playbook): Promise<void> {
  const playsPerPage = 16;
  const plays = playbook.plays || [];

  if (plays.length === 0) {
    throw new Error('El playbook no contiene jugadas para exportar.');
  }

  // Dividir jugadas en páginas de hasta 16 celdas (4 columnas x 4 filas)
  const pages: Play[][] = [];
  for (let i = 0; i < plays.length; i += playsPerPage) {
    pages.push(plays.slice(i, i + playsPerPage));
  }

  const pagesHtml = pages
    .map((pagePlays, pageIndex) => {
      const cellsHtml = pagePlays
        .map((play) => {
          const svgContent = renderPlaySvg(play, playbook.type);
          return `
            <div class="grid-cell">
              ${svgContent}
            </div>
          `;
        })
        .join('');

      return `
        <div class="page ${pageIndex > 0 ? 'page-break' : ''}">
          <div class="page-header">
            <span class="header-title">${playbook.name}</span>
            <span class="header-meta">${playbook.type.toUpperCase()} • ${playbook.category} • ${playbook.modality} • Pág. ${pageIndex + 1} de ${pages.length}</span>
          </div>
          <div class="dense-grid">
            ${cellsHtml}
          </div>
        </div>
      `;
    })
    .join('');

  const fullHtml = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${playbook.name} - Playbook</title>
        <style>
          @page {
            size: letter portrait;
            margin: 6mm;
          }
          * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
          }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            background-color: #ffffff;
            color: #111827;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .page {
            width: 100%;
            height: 100%;
            display: flex;
            flex-direction: column;
          }
          .page-break {
            page-break-before: always;
            break-before: page;
          }
          .page-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding-bottom: 4px;
            margin-bottom: 6px;
            border-bottom: 1.5px solid #000;
          }
          .header-title {
            font-size: 11pt;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          .header-meta {
            font-size: 8pt;
            font-weight: 600;
            color: #4b5563;
          }
          /* Cuadrícula densa: 4 columnas x 4 filas = 16 jugadas */
          .dense-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            grid-template-rows: repeat(4, 1fr);
            gap: 4px;
            width: 100%;
            height: 94vh;
          }
          /* Cada celda contiene exclusivamente el gráfico de la jugada (sin notas) */
          .grid-cell {
            border: 1px solid #1f2937;
            border-radius: 4px;
            overflow: hidden;
            background: #143e22;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 0;
            width: 100%;
            height: 100%;
          }
          .play-svg {
            width: 100%;
            height: 100%;
            object-fit: fill;
            display: block;
          }
        </style>
      </head>
      <body>
        ${pagesHtml}
      </body>
    </html>
  `;

  // Generar el archivo PDF
  const { uri } = await Print.printToFileAsync({
    html: fullHtml,
    base64: false,
  });

  // Compartir o abrir diálogo de impresión
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      UTI: '.pdf',
      mimeType: 'application/pdf',
      dialogTitle: `Exportar Playbook: ${playbook.name}`,
    });
  }
}
