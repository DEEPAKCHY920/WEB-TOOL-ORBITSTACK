/**
 * Orbitstack Tools - Shared OpenXML PowerPoint (.pptx) Parser & Canvas Renderer
 */
(function (global) {
  'use strict';

  const EMU_PER_INCH = 914400;
  const DEFAULT_THEME = {
    dk1: '#0F172A',
    lt1: '#FFFFFF',
    dk2: '#1E293B',
    lt2: '#F8FAFC',
    tx1: '#0F172A',
    tx2: '#334155',
    bg1: '#FFFFFF',
    bg2: '#F1F5F9',
    accent1: '#2563EB',
    accent2: '#0EA5E9',
    accent3: '#10B981',
    accent4: '#F59E0B',
    accent5: '#8B5CF6',
    accent6: '#EF4444'
  };

  function getChildrenByLocalName(node, localName) {
    if (!node || !node.children) return [];
    const out = [];
    for (let i = 0; i < node.children.length; i++) {
      if (node.children[i].localName === localName) out.push(node.children[i]);
    }
    return out;
  }

  function findFirstByLocalName(node, localName) {
    if (!node) return null;
    const all = node.getElementsByTagName('*');
    for (let i = 0; i < all.length; i++) {
      if (all[i].localName === localName) return all[i];
    }
    return null;
  }

  function findAllByLocalName(node, localName) {
    if (!node) return [];
    const all = node.getElementsByTagName('*');
    const out = [];
    for (let i = 0; i < all.length; i++) {
      if (all[i].localName === localName) out.push(all[i]);
    }
    return out;
  }

  function getAttrAnyNs(el, name) {
    if (!el || !el.attributes) return null;
    for (let i = 0; i < el.attributes.length; i++) {
      const a = el.attributes[i];
      if (a.localName === name || a.name === name) return a.value;
    }
    return null;
  }

  function normalizeZipTarget(baseFolder, target) {
    const clean = String(target || '').replace(/\\/g, '/');
    if (clean.startsWith('/')) return clean.replace(/^\/+/, '');
    const parts = (baseFolder ? baseFolder.split('/').filter(Boolean) : []).concat(clean.split('/'));
    const resolved = [];
    for (const seg of parts) {
      if (!seg || seg === '.') continue;
      if (seg === '..') resolved.pop();
      else resolved.push(seg);
    }
    return resolved.join('/');
  }

  function resolveColorFromContainer(containerEl, theme) {
    if (!containerEl) return null;
    const srgb = findFirstByLocalName(containerEl, 'srgbClr');
    if (srgb) {
      const val = srgb.getAttribute('val');
      if (val && /^[0-9A-Fa-f]{6}$/.test(val)) return `#${val}`;
    }
    const scheme = findFirstByLocalName(containerEl, 'schemeClr');
    if (scheme) {
      const key = scheme.getAttribute('val');
      if (key && theme[key]) return theme[key];
    }
    return null;
  }

  async function parseTheme(zip, parser) {
    const theme = { ...DEFAULT_THEME };
    const themeFile = zip.file('ppt/theme/theme1.xml');
    if (!themeFile) return theme;
    try {
      const doc = parser.parseFromString(await themeFile.async('text'), 'application/xml');
      const clrScheme = findFirstByLocalName(doc, 'clrScheme');
      if (!clrScheme) return theme;
      Array.from(clrScheme.children).forEach((entry) => {
        const srgb = findFirstByLocalName(entry, 'srgbClr');
        const sys = findFirstByLocalName(entry, 'sysClr');
        if (srgb && srgb.getAttribute('val')) {
          theme[entry.localName] = `#${srgb.getAttribute('val')}`;
        } else if (sys && sys.getAttribute('lastClr')) {
          theme[entry.localName] = `#${sys.getAttribute('lastClr')}`;
        }
      });
    } catch (_) {}
    return theme;
  }

  async function parseRelsMap(zip, relsPath, baseFolder, parser) {
    const map = {};
    const rf = zip.file(relsPath);
    if (!rf) return map;
    const doc = parser.parseFromString(await rf.async('text'), 'application/xml');
    findAllByLocalName(doc, 'Relationship').forEach((rel) => {
      const id = rel.getAttribute('Id');
      const target = rel.getAttribute('Target');
      if (id && target) {
        map[id] = normalizeZipTarget(baseFolder, target);
      }
    });
    return map;
  }

  function parseXfrm(node) {
    const xfrm = findFirstByLocalName(node, 'xfrm');
    if (!xfrm) return null;
    const off = findFirstByLocalName(xfrm, 'off');
    const ext = findFirstByLocalName(xfrm, 'ext');
    if (!off || !ext) return null;
    const x = (Number(off.getAttribute('x')) || 0) / EMU_PER_INCH;
    const y = (Number(off.getAttribute('y')) || 0) / EMU_PER_INCH;
    const w = (Number(ext.getAttribute('cx')) || 0) / EMU_PER_INCH;
    const h = (Number(ext.getAttribute('cy')) || 0) / EMU_PER_INCH;
    if (w <= 0 || h <= 0) return null;
    return { x, y, w, h };
  }

  function parseParagraphs(txBodyEl, theme) {
    if (!txBodyEl) return [];
    const paras = getChildrenByLocalName(txBodyEl, 'p');
    const out = [];

    paras.forEach((pEl) => {
      const pPr = getChildrenByLocalName(pEl, 'pPr')[0];
      const algnRaw = pPr ? pPr.getAttribute('algn') : null;
      const align = algnRaw === 'ctr' ? 'center' : algnRaw === 'r' ? 'right' : 'left';
      const buCharEl = pPr ? findFirstByLocalName(pPr, 'buChar') : null;
      const buAutoEl = pPr ? findFirstByLocalName(pPr, 'buAutoNum') : null;
      const isBullet = Boolean(buCharEl || buAutoEl);

      const runs = [];
      Array.from(pEl.children).forEach((child) => {
        if (child.localName === 'r' || child.localName === 'fld') {
          const rPr = getChildrenByLocalName(child, 'rPr')[0];
          const tEl = getChildrenByLocalName(child, 't')[0];
          const text = tEl ? tEl.textContent : '';
          if (!text) return;

          const szAttr = rPr ? Number(rPr.getAttribute('sz')) : NaN;
          const fontSizePt = !Number.isNaN(szAttr) && szAttr > 0 ? szAttr / 100 : 18;
          const bold = rPr ? rPr.getAttribute('b') === '1' : false;
          const italic = rPr ? rPr.getAttribute('i') === '1' : false;
          const solidFill = rPr ? getChildrenByLocalName(rPr, 'solidFill')[0] : null;
          const color = resolveColorFromContainer(solidFill, theme) || theme.tx1 || '#0F172A';
          const latin = rPr ? findFirstByLocalName(rPr, 'latin') : null;
          const fontFace = (latin && latin.getAttribute('typeface')) || 'Inter, Arial, sans-serif';

          runs.push({ text, fontSizePt, bold, italic, color, fontFace });
        } else if (child.localName === 'br') {
          runs.push({ text: '\n', fontSizePt: 18, bold: false, italic: false, color: theme.tx1 || '#0F172A', fontFace: 'Inter, Arial, sans-serif' });
        }
      });

      if (runs.length) {
        out.push({ align, isBullet, runs });
      }
    });

    return out;
  }

  async function mediaZipEntryToDataUri(zip, entryPath) {
    const file = zip.file(entryPath);
    if (!file) return null;
    const ext = (entryPath.split('.').pop() || 'png').toLowerCase();
    const mimeMap = {
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      gif: 'image/gif',
      webp: 'image/webp',
      svg: 'image/svg+xml'
    };
    const mime = mimeMap[ext];
    if (!mime) return null;
    const b64 = await file.async('base64');
    return `data:${mime};base64,${b64}`;
  }

  async function parsePptxDeck(file) {
    const core = global.OrbitstackDocCore;
    const { zip } = await core.validateOfficeArchive(file, 'pptx');
    const parser = new DOMParser();
    const theme = await parseTheme(zip, parser);

    let slideWidthIn = 10;
    let slideHeightIn = 7.5;
    let slidePaths = [];

    const presFile = zip.file('ppt/presentation.xml');
    if (presFile) {
      const presDoc = parser.parseFromString(await presFile.async('text'), 'application/xml');
      const sldSz = findFirstByLocalName(presDoc, 'sldSz');
      if (sldSz) {
        const cx = Number(sldSz.getAttribute('cx'));
        const cy = Number(sldSz.getAttribute('cy'));
        if (cx > 0 && cy > 0) {
          slideWidthIn = cx / EMU_PER_INCH;
          slideHeightIn = cy / EMU_PER_INCH;
        }
      }

      const presRels = await parseRelsMap(zip, 'ppt/_rels/presentation.xml.rels', 'ppt', parser);
      const sldIds = findAllByLocalName(presDoc, 'sldId');
      sldIds.forEach((sldId) => {
        const rid = getAttrAnyNs(sldId, 'id') || sldId.getAttribute('r:id');
        if (rid && presRels[rid]) {
          slidePaths.push(presRels[rid]);
        }
      });
    }

    if (!slidePaths.length) {
      slidePaths = Object.keys(zip.files)
        .filter((k) => /^ppt\/slides\/slide\d+\.xml$/i.test(k))
        .sort((a, b) => {
          const na = parseInt(a.match(/\d+/)[0], 10);
          const nb = parseInt(b.match(/\d+/)[0], 10);
          return na - nb;
        });
    }

    if (!slidePaths.length) {
      throw new Error(`"${file.name}" does not contain any readable slides.`);
    }

    const slides = [];

    for (let i = 0; i < slidePaths.length; i++) {
      const slidePath = slidePaths[i];
      const slideFile = zip.file(slidePath);
      if (!slideFile) continue;

      const slideDoc = parser.parseFromString(await slideFile.async('text'), 'application/xml');
      const slideName = slidePath.split('/').pop();
      const slideDir = slidePath.slice(0, slidePath.lastIndexOf('/'));
      const relsPath = `${slideDir}/_rels/${slideName}.rels`;
      const slideRels = await parseRelsMap(zip, relsPath, slideDir, parser);

      // Slide Background
      let background = '#FFFFFF';
      const bgEl = findFirstByLocalName(slideDoc, 'bg');
      if (bgEl) {
        const bgPr = findFirstByLocalName(bgEl, 'bgPr') || bgEl;
        const solid = findFirstByLocalName(bgPr, 'solidFill');
        const resolved = resolveColorFromContainer(solid, theme);
        if (resolved) background = resolved;
      }

      const elements = [];
      const spTree = findFirstByLocalName(slideDoc, 'spTree');
      if (spTree) {
        for (const node of Array.from(spTree.children)) {
          const name = node.localName;

          if (name === 'pic') {
            const box = parseXfrm(node);
            const blip = findFirstByLocalName(node, 'blip');
            const embedId = blip ? (getAttrAnyNs(blip, 'embed') || blip.getAttribute('r:embed')) : null;
            const mediaPath = embedId ? slideRels[embedId] : null;
            const dataUri = mediaPath ? await mediaZipEntryToDataUri(zip, mediaPath) : null;
            if (box && dataUri) {
              elements.push({ type: 'image', box, dataUri });
            }
          } else if (name === 'sp') {
            const box = parseXfrm(node);
            if (!box) continue;
            const spPr = getChildrenByLocalName(node, 'spPr')[0];
            const solidFill = spPr ? getChildrenByLocalName(spPr, 'solidFill')[0] : null;
            const fillColor = resolveColorFromContainer(solidFill, theme);
            const ln = spPr ? getChildrenByLocalName(spPr, 'ln')[0] : null;
            const lnFill = ln ? getChildrenByLocalName(ln, 'solidFill')[0] : null;
            const strokeColor = resolveColorFromContainer(lnFill, theme);
            const prstGeom = spPr ? findFirstByLocalName(spPr, 'prstGeom') : null;
            const shapeKind = (prstGeom && prstGeom.getAttribute('prst')) || 'rect';
            const txBody = getChildrenByLocalName(node, 'txBody')[0];
            const paragraphs = parseParagraphs(txBody, theme);

            if (fillColor || strokeColor || paragraphs.length) {
              elements.push({ type: 'shape', box, fillColor, strokeColor, shapeKind, paragraphs });
            }
          } else if (name === 'graphicFrame') {
            const box = parseXfrm(node);
            const tbl = findFirstByLocalName(node, 'tbl');
            if (box && tbl) {
              const rows = [];
              getChildrenByLocalName(tbl, 'tr').forEach((trEl) => {
                const rowCells = [];
                getChildrenByLocalName(trEl, 'tc').forEach((tcEl) => {
                  const txBody = getChildrenByLocalName(tcEl, 'txBody')[0];
                  const cellParas = parseParagraphs(txBody, theme);
                  const text = cellParas.map((p) => p.runs.map((r) => r.text).join('')).join('\n');
                  const tcPr = getChildrenByLocalName(tcEl, 'tcPr')[0];
                  const fillEl = tcPr ? getChildrenByLocalName(tcPr, 'solidFill')[0] : null;
                  const fill = resolveColorFromContainer(fillEl, theme);
                  rowCells.push({ text, fill });
                });
                if (rowCells.length) rows.push(rowCells);
              });
              if (rows.length) {
                elements.push({ type: 'table', box, rows });
              }
            }
          }
        }
      }

      slides.push({ index: slides.length + 1, background, elements });
    }

    return {
      fileName: file.name,
      fileSize: file.size,
      widthIn: slideWidthIn,
      heightIn: slideHeightIn,
      slides
    };
  }

  function loadImageAsync(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function wrapParagraphLines(ctx, fullText, maxWidth) {
    const lines = [];
    const hardParts = String(fullText || '').split('\n');
    hardParts.forEach((part) => {
      const words = part.split(/\s+/);
      let current = '';
      words.forEach((w) => {
        const test = current ? `${current} ${w}` : w;
        if (ctx.measureText(test).width > maxWidth && current) {
          lines.push(current);
          current = w;
        } else {
          current = test;
        }
      });
      if (current || hardParts.length > 1) lines.push(current);
    });
    return lines;
  }

  async function renderSlideToCanvas(slide, widthIn, heightIn, dpi = 144) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(320, Math.round(widthIn * dpi));
    canvas.height = Math.max(180, Math.round(heightIn * dpi));
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = slide.background || '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const pxPerIn = dpi;
    const ptToPx = dpi / 72;

    for (const el of slide.elements) {
      const x = el.box.x * pxPerIn;
      const y = el.box.y * pxPerIn;
      const w = el.box.w * pxPerIn;
      const h = el.box.h * pxPerIn;

      if (el.type === 'image') {
        const img = await loadImageAsync(el.dataUri);
        if (img) {
          ctx.drawImage(img, x, y, w, h);
        }
      } else if (el.type === 'shape') {
        ctx.save();
        if (el.fillColor) {
          ctx.fillStyle = el.fillColor;
          if (el.shapeKind === 'ellipse') {
            ctx.beginPath();
            ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillRect(x, y, w, h);
          }
        }
        if (el.strokeColor) {
          ctx.strokeStyle = el.strokeColor;
          ctx.lineWidth = Math.max(1, dpi / 72);
          ctx.strokeRect(x, y, w, h);
        }

        if (el.paragraphs && el.paragraphs.length) {
          const pad = Math.min(12, w * 0.05);
          let cursorY = y + pad;
          const maxTextW = Math.max(20, w - pad * 2);

          ctx.beginPath();
          ctx.rect(x, y, w, h);
          ctx.clip();

          for (const para of el.paragraphs) {
            const firstRun = para.runs[0] || { fontSizePt: 18, bold: false, italic: false, color: '#0F172A' };
            const fontPx = Math.max(8, Math.round(firstRun.fontSizePt * ptToPx));
            const styleStr = `${firstRun.italic ? 'italic ' : ''}${firstRun.bold ? 'bold ' : ''}${fontPx}px Inter, Arial, sans-serif`;
            ctx.font = styleStr;
            ctx.fillStyle = firstRun.color || '#0F172A';
            ctx.textBaseline = 'top';

            const prefix = para.isBullet ? '• ' : '';
            const plain = prefix + para.runs.map((r) => r.text).join('');
            const wrapped = wrapParagraphLines(ctx, plain, maxTextW);
            const lineH = fontPx * 1.28;

            for (const line of wrapped) {
              if (cursorY + lineH > y + h + lineH * 0.4) break;
              let drawX = x + pad;
              if (para.align === 'center') {
                drawX = x + pad + (maxTextW - ctx.measureText(line).width) / 2;
              } else if (para.align === 'right') {
                drawX = x + w - pad - ctx.measureText(line).width;
              }
              ctx.fillText(line, drawX, cursorY);
              cursorY += lineH;
            }
            cursorY += fontPx * 0.25;
          }
        }
        ctx.restore();
      } else if (el.type === 'table' && el.rows.length) {
        const rowCount = el.rows.length;
        const colCount = el.rows.reduce((m, r) => Math.max(m, r.length), 1);
        const cellW = w / colCount;
        const cellH = h / rowCount;
        const fontPx = Math.max(9, Math.min(16, Math.round(cellH * 0.36)));

        ctx.save();
        ctx.font = `${fontPx}px Inter, Arial, sans-serif`;
        ctx.textBaseline = 'middle';

        el.rows.forEach((row, rIdx) => {
          row.forEach((cell, cIdx) => {
            const cx = x + cIdx * cellW;
            const cy = y + rIdx * cellH;
            ctx.fillStyle = cell.fill || (rIdx === 0 ? '#E2E8F0' : '#FFFFFF');
            ctx.fillRect(cx, cy, cellW, cellH);
            ctx.strokeStyle = '#94A3B8';
            ctx.lineWidth = 1;
            ctx.strokeRect(cx, cy, cellW, cellH);

            ctx.fillStyle = '#0F172A';
            const label = String(cell.text || '').replace(/\n/g, ' ').slice(0, 48);
            ctx.fillText(label, cx + 6, cy + cellH / 2, Math.max(10, cellW - 12));
          });
        });
        ctx.restore();
      }
    }

    return canvas;
  }

  global.OrbitstackPptxCore = {
    parsePptxDeck,
    renderSlideToCanvas
  };
})(window);
