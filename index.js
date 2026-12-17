/**
 * CALCULADORA DE TAMAÑO DE POSICIÓN Y GESTIÓN DE RIESGO
 * Soporta cálculo de posiciones LONG y SHORT con control de apalancamiento,
 * objetivos Take Profit, estimación de comisiones, liquidación y bitácora.
 */

// =============================================================================
// 1. FUNCIONES MATEMÁTICAS CENTRALES (LONG Y SHORT)
// =============================================================================

/**
 * Cálculo de posición LONG (Alcista)
 */
function poscisionLong(capitalTrabajo, capitalArriesgar, stopLoss, precioEntrada, feePercent = 0.06) {
  const riesgo = capitalArriesgar / 100;
  const numerador = capitalTrabajo * riesgo; // Dólares en riesgo puro
  const porcentaje = stopLoss / 100;

  const calculoStoploss = precioEntrada - (precioEntrada * porcentaje);
  const denominador = precioEntrada - calculoStoploss;

  // Tamaño de la posición en unidades del activo (ej. BTC)
  const tamanoPosicion = denominador > 0 ? (numerador / denominador) : 0;
  const porcionUSDT = precioEntrada * tamanoPosicion;
  const apalancar = capitalTrabajo > 0 ? (porcionUSDT / capitalTrabajo) : 0;

  // Comisiones aproximadas (Apertura + Cierre sobre el notional)
  const comisionEstimada = porcionUSDT * (feePercent / 100) * 2;
  const perdidaConComisiones = numerador + comisionEstimada;

  // Precio de liquidación estimado (modelo aislado de margen)
  const liquidacionEstimada = apalancar > 1 
    ? Math.max(0, precioEntrada * (1 - (1 / apalancar) * 0.9)) 
    : 0;

  // Objetivos de beneficios
  const ratios = [
    { ratio: '1:1', multiplicador: 1 },
    { ratio: '1:2', multiplicador: 2 },
    { ratio: '1:3', multiplicador: 3 },
    { ratio: '1:4', multiplicador: 4 }
  ];

  const takeProfits = ratios.map(item => {
    const precioTP = precioEntrada + (precioEntrada * porcentaje * item.multiplicador);
    const gananciaBruta = numerador * item.multiplicador;
    const gananciaNeta = Math.max(0, gananciaBruta - comisionEstimada);
    return {
      nombre: `TP ${item.ratio}`,
      ratio: item.ratio,
      multiplicador: item.multiplicador,
      precioTP: Number(precioTP.toFixed(2)),
      gananciaBruta: Number(gananciaBruta.toFixed(2)),
      comisionEstimada: Number(comisionEstimada.toFixed(2)),
      gananciaNeta: Number(gananciaNeta.toFixed(2))
    };
  });

  return {
    Tipo: 'LONG',
    Entrada: Number(precioEntrada),
    Size: Number(tamanoPosicion.toFixed(6)),
    ValorUSDT: Number(porcionUSDT.toFixed(2)),
    StopLossTamano: Number(denominador.toFixed(2)),
    StopLossSalida: Number(calculoStoploss.toFixed(2)),
    StopLossPorcentaje: Number(stopLoss.toFixed(2)),
    Apalancar: Number(apalancar.toFixed(2)),
    Perdida_sin_comisiones: Number(numerador.toFixed(2)),
    Comision_estimada: Number(comisionEstimada.toFixed(2)),
    Perdida_con_comisiones: Number(perdidaConComisiones.toFixed(2)),
    Liquidacion_estimada: Number(liquidacionEstimada.toFixed(2)),
    Beneficio_1_a_1: takeProfits[0].precioTP,
    Beneficio_2_a_2: takeProfits[1].precioTP,
    Beneficios_3_a_3: takeProfits[2].precioTP,
    Gananncia: takeProfits[0].gananciaBruta,
    Ganancia01: takeProfits[1].gananciaBruta,
    Ganancia02: takeProfits[2].gananciaBruta,
    TakeProfits: takeProfits
  };
}

/**
 * Cálculo de posición SHORT (Bajista)
 */
function posicionShort(capitalTrabajo, capitalArriesgar, stopLoss, precioEntrada, feePercent = 0.06) {
  const riesgo = capitalArriesgar / 100;
  const numerador = capitalTrabajo * riesgo; // Dólares en riesgo puro
  const porcentaje = stopLoss / 100;

  const calculoStoploss = precioEntrada + (precioEntrada * porcentaje);
  const denominador = Math.abs(precioEntrada - calculoStoploss);

  // Tamaño de la posición en unidades del activo
  const tamanoPosicion = denominador > 0 ? (numerador / denominador) : 0;
  const porcionUSDT = precioEntrada * tamanoPosicion;
  const apalancar = capitalTrabajo > 0 ? (porcionUSDT / capitalTrabajo) : 0;

  // Comisiones aproximadas (Apertura + Cierre sobre el notional)
  const comisionEstimada = porcionUSDT * (feePercent / 100) * 2;
  const perdidaConComisiones = numerador + comisionEstimada;

  // Precio de liquidación estimado para Short (modelo aislado)
  const liquidacionEstimada = apalancar > 1 
    ? (precioEntrada * (1 + (1 / apalancar) * 0.9)) 
    : 0;

  // Objetivos de beneficios
  const ratios = [
    { ratio: '1:1', multiplicador: 1 },
    { ratio: '1:2', multiplicador: 2 },
    { ratio: '1:3', multiplicador: 3 },
    { ratio: '1:4', multiplicador: 4 }
  ];

  const takeProfits = ratios.map(item => {
    const precioTP = Math.max(0, precioEntrada - (precioEntrada * porcentaje * item.multiplicador));
    const gananciaBruta = numerador * item.multiplicador;
    const gananciaNeta = Math.max(0, gananciaBruta - comisionEstimada);
    return {
      nombre: `TP ${item.ratio}`,
      ratio: item.ratio,
      multiplicador: item.multiplicador,
      precioTP: Number(precioTP.toFixed(2)),
      gananciaBruta: Number(gananciaBruta.toFixed(2)),
      comisionEstimada: Number(comisionEstimada.toFixed(2)),
      gananciaNeta: Number(gananciaNeta.toFixed(2))
    };
  });

  return {
    Tipo: 'SHORT',
    Entrada: Number(precioEntrada),
    Size: Number(tamanoPosicion.toFixed(6)),
    ValorUSDT: Number(porcionUSDT.toFixed(2)),
    StopLossTamano: Number(denominador.toFixed(2)),
    StopLossSalida: Number(calculoStoploss.toFixed(2)),
    StopLossPorcentaje: Number(stopLoss.toFixed(2)),
    Apalancar: Number(apalancar.toFixed(2)),
    Perdida_sin_comisiones: Number(numerador.toFixed(2)),
    Comision_estimada: Number(comisionEstimada.toFixed(2)),
    Perdida_con_comisiones: Number(perdidaConComisiones.toFixed(2)),
    Liquidacion_estimada: Number(liquidacionEstimada.toFixed(2)),
    Beneficio_1_a_1: takeProfits[0].precioTP,
    Beneficio_2_a_2: takeProfits[1].precioTP,
    Beneficios_3_a_3: takeProfits[2].precioTP,
    Gananncia: takeProfits[0].gananciaBruta,
    Ganancia01: takeProfits[1].gananciaBruta,
    Ganancia02: takeProfits[2].gananciaBruta,
    TakeProfits: takeProfits
  };
}

// =============================================================================
// 2. CONTROLADOR INTERACTIVO PARA EL NAVEGADOR
// =============================================================================

let ultimoCalculo = null;
let modoStopLoss = 'percent'; // 'percent' o 'price'
const STORAGE_KEY = 'position_trader_history_v1';

if (typeof window !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    initApp();
  });
}

function initApp() {
  const form = document.getElementById('calculatorForm');
  const btnCalcLong = document.getElementById('btnCalcLong');
  const btnCalcShort = document.getElementById('btnCalcShort');
  const btnReset = document.getElementById('btnResetForm');
  const btnHelpToggle = document.getElementById('btnHelpToggle');
  const helpBox = document.getElementById('helpBox');
  const btnCopyPlan = document.getElementById('btnCopyPlan');
  const btnSaveTrade = document.getElementById('btnSaveTrade');
  const btnClearHistory = document.getElementById('btnClearHistory');

  const capitalTrabajoInput = document.getElementById('capitalTrabajo');
  const capitalArriesgarInput = document.getElementById('capitalArriesgar');
  const precioEntradaInput = document.getElementById('precioEntrada');
  const stopLossInput = document.getElementById('stopLoss');
  const stopLossPriceInput = document.getElementById('stopLossPriceInput');

  const btnModePercent = document.getElementById('btnModePercent');
  const btnModePrice = document.getElementById('btnModePrice');
  const slPercentContainer = document.getElementById('slPercentContainer');
  const slPriceContainer = document.getElementById('slPriceContainer');

  const quickChips = document.querySelectorAll('.chip[data-risk]');

  // Alternar ayuda
  btnHelpToggle.addEventListener('click', () => {
    helpBox.classList.toggle('hidden');
  });

  // Selector de chips rápidos de riesgo
  quickChips.forEach(chip => {
    chip.addEventListener('click', () => {
      quickChips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      capitalArriesgarInput.value = chip.dataset.risk;
      actualizarPreviewRiesgo();
    });
  });

  // Actualizar preview de riesgo al tipear
  capitalTrabajoInput.addEventListener('input', actualizarPreviewRiesgo);
  capitalArriesgarInput.addEventListener('input', () => {
    quickChips.forEach(c => c.classList.remove('active'));
    actualizarPreviewRiesgo();
  });

  // Alternar Modo Stop Loss (% vs Precio)
  btnModePercent.addEventListener('click', () => {
    setStopLossMode('percent');
  });

  btnModePrice.addEventListener('click', () => {
    setStopLossMode('price');
  });

  function setStopLossMode(mode) {
    modoStopLoss = mode;
    if (mode === 'percent') {
      btnModePercent.classList.add('active');
      btnModePrice.classList.remove('active');
      slPercentContainer.classList.remove('hidden');
      slPriceContainer.classList.add('hidden');
    } else {
      btnModePrice.classList.add('active');
      btnModePercent.classList.remove('active');
      slPriceContainer.classList.remove('hidden');
      slPercentContainer.classList.add('hidden');

      // Si no tiene precio de SL, calcular uno referencial
      const entrada = parseFloat(precioEntradaInput.value);
      const slPct = parseFloat(stopLossInput.value) || 2;
      if (entrada > 0 && (!stopLossPriceInput.value || parseFloat(stopLossPriceInput.value) <= 0)) {
        stopLossPriceInput.value = (entrada * (1 - slPct / 100)).toFixed(2);
      }
    }
    actualizarHelperSL();
  }

  stopLossInput.addEventListener('input', actualizarHelperSL);
  stopLossPriceInput.addEventListener('input', actualizarHelperSL);
  precioEntradaInput.addEventListener('input', actualizarHelperSL);

  // Botón Long
  btnCalcLong.addEventListener('click', () => {
    ejecutarCalculo('LONG');
  });

  // Botón Short
  btnCalcShort.addEventListener('click', () => {
    ejecutarCalculo('SHORT');
  });

  // Reset
  btnReset.addEventListener('click', () => {
    form.reset();
    document.getElementById('assetSymbol').value = 'BTC/USDT';
    capitalTrabajoInput.value = '101.03';
    capitalArriesgarInput.value = '50';
    precioEntradaInput.value = '62760.5';
    stopLossInput.value = '2';
    document.getElementById('feePercentage').value = '0.06';
    document.getElementById('maxBrokerLeverage').value = '50';
    setStopLossMode('percent');
    actualizarPreviewRiesgo();
    ejecutarCalculo('LONG');
  });

  // Copiar al portapapeles
  btnCopyPlan.addEventListener('click', copiarPlanTrade);

  // Guardar en bitácora
  btnSaveTrade.addEventListener('click', guardarEnBitacora);

  // Vaciar bitácora
  btnClearHistory.addEventListener('click', vaciarBitacora);

  // Inicializar estado y primera ejecución
  actualizarPreviewRiesgo();
  cargarBitacora();
  ejecutarCalculo('LONG');
}

/**
 * Actualiza el texto de previsión de dinero arriesgado
 */
function actualizarPreviewRiesgo() {
  const capital = parseFloat(document.getElementById('capitalTrabajo').value) || 0;
  const riesgoPct = parseFloat(document.getElementById('capitalArriesgar').value) || 0;
  const riesgoDolares = (capital * (riesgoPct / 100)).toFixed(2);
  const previewSpan = document.getElementById('riskInDollars');
  if (previewSpan) {
    previewSpan.textContent = `Pérdida max: ~$${riesgoDolares}`;
  }
}

/**
 * Actualiza la leyenda explicativa del Stop Loss
 */
function actualizarHelperSL() {
  const helper = document.getElementById('slDynamicHelper');
  const entrada = parseFloat(document.getElementById('precioEntrada').value) || 0;
  if (!helper) return;

  if (modoStopLoss === 'percent') {
    const slPct = parseFloat(document.getElementById('stopLoss').value) || 0;
    helper.textContent = `Distancia al SL: ${slPct.toFixed(2)}% del precio de entrada`;
  } else {
    const slPrice = parseFloat(document.getElementById('stopLossPriceInput').value) || 0;
    if (entrada > 0 && slPrice > 0) {
      const diffPct = Math.abs((entrada - slPrice) / entrada * 100);
      helper.textContent = `Distancia al SL: $${Math.abs(entrada - slPrice).toFixed(2)} (${diffPct.toFixed(2)}%)`;
    } else {
      helper.textContent = `Introduce el precio exacto de salida`;
    }
  }
}

/**
 * Lee los valores, valida y ejecuta el cálculo para LONG o SHORT
 */
function ejecutarCalculo(tipo = 'LONG') {
  const capitalTrabajo = parseFloat(document.getElementById('capitalTrabajo').value);
  const capitalArriesgar = parseFloat(document.getElementById('capitalArriesgar').value);
  const precioEntrada = parseFloat(document.getElementById('precioEntrada').value);
  const feePercent = parseFloat(document.getElementById('feePercentage').value) || 0.06;
  const maxLeverage = parseFloat(document.getElementById('maxBrokerLeverage').value) || 50;
  const asset = document.getElementById('assetSymbol').value.trim() || 'ACTIVO';

  if (!capitalTrabajo || capitalTrabajo <= 0) {
    alert('Por favor, ingresa un Capital de Trabajo válido mayor a 0.');
    return;
  }
  if (!capitalArriesgar || capitalArriesgar <= 0) {
    alert('Por favor, ingresa un porcentaje de riesgo mayor a 0.');
    return;
  }
  if (!precioEntrada || precioEntrada <= 0) {
    alert('Por favor, ingresa un Precio de Entrada válido.');
    return;
  }

  // Resolver porcentaje de Stop Loss
  let stopLossPct = 0;
  if (modoStopLoss === 'percent') {
    stopLossPct = parseFloat(document.getElementById('stopLoss').value);
    if (!stopLossPct || stopLossPct <= 0) {
      alert('Por favor, ingresa un porcentaje de Stop Loss válido.');
      return;
    }
  } else {
    const precioSL = parseFloat(document.getElementById('stopLossPriceInput').value);
    if (!precioSL || precioSL <= 0) {
      alert('Por favor, ingresa un precio de Stop Loss válido.');
      return;
    }
    if (tipo === 'LONG' && precioSL >= precioEntrada) {
      alert('En una posición LONG, el Stop Loss debe ser menor al precio de entrada.');
      return;
    }
    if (tipo === 'SHORT' && precioSL <= precioEntrada) {
      alert('En una posición SHORT, el Stop Loss debe ser mayor al precio de entrada.');
      return;
    }
    stopLossPct = Math.abs((precioEntrada - precioSL) / precioEntrada) * 100;
  }

  // Ejecución de la función matemática
  let resultado;
  if (tipo === 'LONG') {
    resultado = poscisionLong(capitalTrabajo, capitalArriesgar, stopLossPct, precioEntrada, feePercent);
  } else {
    resultado = posicionShort(capitalTrabajo, capitalArriesgar, stopLossPct, precioEntrada, feePercent);
  }

  resultado.Activo = asset;
  resultado.MaxBrokerLeverage = maxLeverage;
  ultimoCalculo = resultado;

  renderResultados(resultado);
}

/**
 * Renderiza los resultados en la interfaz
 */
function renderResultados(res) {
  // Badge de Dirección
  const badge = document.getElementById('positionBadge');
  const badgeText = document.getElementById('badgeText');
  if (res.Tipo === 'LONG') {
    badge.className = 'position-badge badge-long';
    badgeText.textContent = `LONG (Alcista) • ${res.Activo}`;
  } else {
    badge.className = 'position-badge badge-short';
    badgeText.textContent = `SHORT (Bajista) • ${res.Activo}`;
  }

  // Métricas Clave
  document.getElementById('valPositionSize').textContent = res.Size.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 6 });
  const assetUnit = res.Activo.split('/')[0] || 'Unidades';
  document.getElementById('valPositionAsset').textContent = `${assetUnit} (${res.Activo})`;

  document.getElementById('valPositionUsdt').textContent = `$${res.ValorUSDT.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const leverageEl = document.getElementById('valLeverage');
  const leverageStatus = document.getElementById('valLeverageStatus');
  leverageEl.textContent = `${res.Apalancar}x`;

  // Alerta de Apalancamiento
  const alertBox = document.getElementById('alertBox');
  const alertMsg = document.getElementById('alertMessage');

  if (res.Apalancar > res.MaxBrokerLeverage) {
    alertBox.className = 'alert-box alert-warning';
    alertBox.classList.remove('hidden');
    alertMsg.textContent = `¡Alerta! El apalancamiento requerido (${res.Apalancar}x) supera el límite configurado (${res.MaxBrokerLeverage}x). Reduce el % de riesgo o amplía tu stop loss.`;
    leverageStatus.textContent = '⚠️ Excede límite';
    leverageStatus.style.color = '#ef4444';
  } else if (res.Apalancar >= 25) {
    alertBox.className = 'alert-box alert-warning';
    alertBox.classList.remove('hidden');
    alertMsg.textContent = `Apalancamiento alto (${res.Apalancar}x): Una pequeña variación del mercado puede liquidar la posición.`;
    leverageStatus.textContent = '⚡ Alto Riesgo';
    leverageStatus.style.color = '#f59e0b';
  } else {
    alertBox.classList.add('hidden');
    leverageStatus.textContent = res.Apalancar <= 5 ? 'Conservador' : 'Moderado';
    leverageStatus.style.color = '#94a3b8';
  }

  // Pérdida Máxima
  document.getElementById('valMaxLoss').textContent = `-$${res.Perdida_sin_comisiones.toFixed(2)}`;
  document.getElementById('valMaxLossSub').textContent = `Con comisiones: -$${res.Perdida_con_comisiones.toFixed(2)}`;

  // Stop Loss
  document.getElementById('valStopLossPrice').textContent = `$${res.StopLossSalida.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  document.getElementById('valStopLossDelta').textContent = `Distancia: ${res.StopLossPorcentaje}% ($${res.StopLossTamano})`;

  // Liquidación Estimada
  const liqEl = document.getElementById('valEstLiqPrice');
  if (res.Liquidacion_estimada > 0) {
    liqEl.textContent = `$${res.Liquidacion_estimada.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
    const distLiq = Math.abs((res.Entrada - res.Liquidacion_estimada) / res.Entrada * 100).toFixed(1);
    document.getElementById('valLiqMargin').textContent = `Distancia liq: ~${distLiq}%`;
  } else {
    liqEl.textContent = 'Sin riesgo liq.';
    document.getElementById('valLiqMargin').textContent = 'Posición 1x sin deuda';
  }

  // Llenar Tabla de Take Profits
  const tbody = document.getElementById('tpTableBody');
  tbody.innerHTML = '';

  res.TakeProfits.forEach(tp => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><span class="tp-tag">${tp.nombre}</span></td>
      <td><strong>${tp.ratio}</strong></td>
      <td><strong>$${tp.precioTP.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong></td>
      <td>+$${tp.gananciaBruta.toFixed(2)} USDT</td>
      <td class="text-muted">-$${tp.comisionEstimada.toFixed(2)} USDT</td>
      <td class="tp-profit-net">+$${tp.gananciaNeta.toFixed(2)} USDT</td>
    `;
    tbody.appendChild(tr);
  });
}

/**
 * Copia el plan de trade formateado al portapapeles
 */
function copiarPlanTrade() {
  if (!ultimoCalculo) return;
  const res = ultimoCalculo;
  const direccionEmoji = res.Tipo === 'LONG' ? '🚀 LONG (COMPRA)' : '🔻 SHORT (VENTA)';

  const texto = `
==============================
📋 PLAN DE TRADING: ${res.Activo}
==============================
Operación: ${direccionEmoji}
Precio de Entrada: $${res.Entrada.toLocaleString('en-US')}
Stop Loss: $${res.StopLossSalida.toLocaleString('en-US')} (${res.StopLossPorcentaje}%)
Tamaño de Posición: ${res.Size} (${res.Activo.split('/')[0] || 'Unidades'})
Valor Notional: $${res.ValorUSDT.toLocaleString('en-US')} USDT
Apalancamiento Recomendado: ${res.Apalancar}x
Riesgo Máximo en SL: -$${res.Perdida_sin_comisiones} USDT (Con fees: -$${res.Perdida_con_comisiones})
Liquidación Estimada: $${res.Liquidacion_estimada > 0 ? res.Liquidacion_estimada : 'N/A'}

🎯 OBJETIVOS DE TOMA DE GANANCIAS:
- TP 1 (1:1): $${res.TakeProfits[0].precioTP} | Beneficio: +$${res.TakeProfits[0].gananciaNeta} USDT
- TP 2 (1:2): $${res.TakeProfits[1].precioTP} | Beneficio: +$${res.TakeProfits[1].gananciaNeta} USDT
- TP 3 (1:3): $${res.TakeProfits[2].precioTP} | Beneficio: +$${res.TakeProfits[2].gananciaNeta} USDT
- TP 4 (1:4): $${res.TakeProfits[3].precioTP} | Beneficio: +$${res.TakeProfits[3].gananciaNeta} USDT
==============================
Generado con PositionTrader PRO
`.trim();

  navigator.clipboard.writeText(texto).then(() => {
    mostrarToast('¡Plan de Trading copiado al portapapeles!');
  }).catch(() => {
    mostrarToast('No se pudo copiar automáticamente. Revisa permisos.');
  });
}

function mostrarToast(mensaje) {
  const toast = document.getElementById('copyToast');
  if (!toast) return;
  toast.textContent = mensaje;
  toast.classList.remove('hidden');
  setTimeout(() => {
    toast.classList.add('hidden');
  }, 3000);
}

/**
 * Bitácora local (LocalStorage)
 */
function guardarEnBitacora() {
  if (!ultimoCalculo) return;
  const res = ultimoCalculo;

  const tradeRecord = {
    id: Date.now(),
    fecha: new Date().toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' }),
    tipo: res.Tipo,
    par: res.Activo,
    entrada: res.Entrada,
    sl: res.StopLossSalida,
    tp2: res.TakeProfits[1].precioTP,
    posicionUsdt: res.ValorUSDT,
    apalancar: res.Apalancar,
    riesgo: res.Perdida_sin_comisiones
  };

  const historial = obtenerHistorial();
  historial.unshift(tradeRecord);
  // Mantener últimos 30 registros
  if (historial.length > 30) historial.pop();

  localStorage.setItem(STORAGE_KEY, JSON.stringify(historial));
  cargarBitacora();
  mostrarToast('¡Operación registrada en la bitácora!');
}

function obtenerHistorial() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function cargarBitacora() {
  const tbody = document.getElementById('historyTableBody');
  if (!tbody) return;

  const historial = obtenerHistorial();
  if (historial.length === 0) {
    tbody.innerHTML = `
      <tr id="emptyHistoryRow">
        <td colspan="10" class="text-center text-muted">Aún no has guardado ningún cálculo en la bitácora. Haz clic en "Guardar en Bitácora" tras calcular un trade.</td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = '';
  historial.forEach(item => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="text-muted">${item.fecha}</td>
      <td><span class="badge-history ${item.tipo.toLowerCase()}">${item.tipo}</span></td>
      <td><strong>${item.par}</strong></td>
      <td>$${item.entrada.toLocaleString('en-US')}</td>
      <td class="font-sl">$${item.sl.toLocaleString('en-US')}</td>
      <td class="tp-profit-net">$${item.tp2.toLocaleString('en-US')}</td>
      <td>$${item.posicionUsdt.toLocaleString('en-US')}</td>
      <td>${item.apalancar}x</td>
      <td class="font-danger">-$${item.riesgo}</td>
      <td>
        <button type="button" class="btn-delete-row" onclick="eliminarRegistroBitacora(${item.id})" title="Eliminar este trade">✖</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function eliminarRegistroBitacora(id) {
  let historial = obtenerHistorial();
  historial = historial.filter(item => item.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(historial));
  cargarBitacora();
}
if (typeof window !== 'undefined') {
  window.eliminarRegistroBitacora = eliminarRegistroBitacora;
}

function vaciarBitacora() {
  if (confirm('¿Deseas vaciar todo el historial de la bitácora?')) {
    localStorage.removeItem(STORAGE_KEY);
    cargarBitacora();
    mostrarToast('Bitácora vaciada.');
  }
}

// =============================================================================
// 3. COMPATIBILIDAD CON NODE.JS (Para pruebas o ejecución directa en terminal)
// =============================================================================
if (typeof window === 'undefined') {
  console.log('--- TEST LONG ---');
  console.log(poscisionLong(101.03, 50, 2, 62760.5));
  console.log('\n--- TEST SHORT ---');
  console.log(posicionShort(101.03, 50, 2, 62760.5));
}
