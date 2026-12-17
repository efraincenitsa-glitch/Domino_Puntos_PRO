const STORAGE_KEY = "domino-puntos-pro-v1";
let deferredInstallPrompt = null;
let partida = null;
let imagenActual = null;

const $ = (id) => document.getElementById(id);
const formSetup = $("formSetup");
const numJugadores = $("numJugadores");
const contenedorJugadores = $("contenedorJugadores");
const pantallaSetup = $("pantallaSetup");
const pantallaPartida = $("pantallaPartida");
const tablaPuntos = $("tablaPuntos");
const ganadorRonda = $("ganadorRonda");
const puntosRonda = $("puntosRonda");
const detalleRonda = $("detalleRonda");
const historialBody = $("historialBody");
const mensajeGanador = $("mensajeGanador");
const modalFinal = $("modalFinal");
const modalTexto = $("modalTexto");
const modalRecomendaciones = $("modalRecomendaciones");
const canvasFoto = $("canvasFoto");
const fotoDomino = $("fotoDomino");
const puntosDetectados = $("puntosDetectados");
const correccionFoto = $("correccionFoto");
const btnDetectarFoto = $("btnDetectarFoto");
const btnUsarFoto = $("btnUsarFoto");

function crearId(){return Math.random().toString(36).slice(2)+Date.now().toString(36)}
function guardar(){localStorage.setItem(STORAGE_KEY, JSON.stringify(partida))}
function cargar(){
  try{
    const data = localStorage.getItem(STORAGE_KEY);
    if(data){partida = JSON.parse(data)}
  }catch(error){console.warn("No se pudo cargar partida", error); partida = null}
}
function formatearFecha(iso){return new Date(iso).toLocaleString("es-MX", {dateStyle:"medium", timeStyle:"short"})}
function escapar(texto){return String(texto ?? "").replace(/[&<>'"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]))}

function renderInputsJugadores(){
  const total = Number(numJugadores.value || 4);
  contenedorJugadores.innerHTML = "";
  for(let i=1;i<=total;i++){
    const input = document.createElement("input");
    input.type = "text";
    input.required = true;
    input.maxLength = 35;
    input.placeholder = `Jugador ${i}`;
    input.value = `Jugador ${i}`;
    input.id = `jugador_${i}`;
    input.name = `jugador_${i}`;
    contenedorJugadores.appendChild(input);
  }
}

function nuevaPartidaDemo(){
  partida = {
    id: crearId(),
    meta: 100,
    nota: "Partida demo",
    creada: new Date().toISOString(),
    terminada: false,
    jugadores: ["José", "Karina", "Sebastian", "Oscar"].map((nombre)=>({id:crearId(), nombre, puntos:0})),
    rondas: []
  };
  partida.rondas.push({id:crearId(), jugadorId:partida.jugadores[0].id, jugador:"José", puntos:18, detalle:"Primera mano", fecha:new Date().toISOString()});
  partida.rondas.push({id:crearId(), jugadorId:partida.jugadores[2].id, jugador:"Sebastian", puntos:26, detalle:"Cierre rápido", fecha:new Date().toISOString()});
  recalcularPuntos(); guardar(); render();
}

function iniciarPartida(event){
  event.preventDefault();
  const total = Number(numJugadores.value);
  const meta = Math.max(1, Number($("metaPuntos").value || 100));
  const nombres = [];
  for(let i=1;i<=total;i++){
    const valor = $(`jugador_${i}`).value.trim();
    nombres.push(valor || `Jugador ${i}`);
  }
  partida = {
    id: crearId(),
    meta,
    nota: $("notaPartida").value.trim(),
    creada: new Date().toISOString(),
    terminada: false,
    jugadores: nombres.map((nombre)=>({id:crearId(), nombre, puntos:0})),
    rondas: []
  };
  guardar(); render();
}

function recalcularPuntos(){
  if(!partida) return;
  partida.jugadores.forEach(j => j.puntos = 0);
  partida.rondas.forEach(r => {
    const jugador = partida.jugadores.find(j => j.id === r.jugadorId);
    if(jugador) jugador.puntos += Number(r.puntos || 0);
  });
}

function registrarRonda(event){
  event.preventDefault();
  if(!partida) return;
  const jugador = partida.jugadores.find(j => j.id === ganadorRonda.value);
  const valor = Number(puntosRonda.value);
  if(!Number.isSafeInteger(valor) || valor < 0 || valor > 1000000){alert("Ingresa puntos enteros entre 0 y 1,000,000.");return}
  const puntos = valor;
  if(!jugador){alert("Selecciona un ganador válido."); return}
  partida.rondas.push({
    id: crearId(),
    jugadorId: jugador.id,
    jugador: jugador.nombre,
    puntos,
    detalle: detalleRonda.value.trim(),
    fecha: new Date().toISOString()
  });
  recalcularPuntos();
  puntosRonda.value = "";
  detalleRonda.value = "";
  revisarGanador(jugador);
  guardar(); render(); mostrarToast(`+${puntos} para ${jugador.nombre}`);
}

function ordenarJugadores(){
  return [...partida.jugadores].sort((a,b)=> b.puntos - a.puntos || a.nombre.localeCompare(b.nombre));
}

function revisarGanador(jugadorUltimaRonda){
  const alcanzaron = partida.jugadores.filter(j => j.puntos >= partida.meta).sort((a,b)=>b.puntos-a.puntos);
  if(alcanzaron.length && !partida.terminada){
    partida.terminada = true;
    const ganador = alcanzaron[0];
    abrirModalGanador(ganador, jugadorUltimaRonda);
  }
}

function abrirModalGanador(ganador){
  const ventaja = ganador.puntos - Math.max(...partida.jugadores.filter(j=>j.id!==ganador.id).map(j=>j.puntos), 0);
  modalTexto.innerHTML = `<strong>${escapar(ganador.nombre)}</strong> llegó a <strong>${ganador.puntos}</strong> puntos y alcanzó la meta de <strong>${partida.meta}</strong>. Ventaja actual: <strong>${ventaja}</strong> puntos.`;
  modalRecomendaciones.innerHTML = recomendaciones(ganador).map(t => `<div class="tip">${t}</div>`).join("");
  mensajeGanador.classList.remove("hidden");
  mensajeGanador.innerHTML = `🏆 ${escapar(ganador.nombre)} alcanzó la meta con ${ganador.puntos} puntos.`;
  modalFinal.classList.remove("hidden");
}

function recomendaciones(ganador){
  const rondas = partida.rondas.length;
  const promedio = rondas ? Math.round(ganador.puntos / rondas) : ganador.puntos;
  return [
    `Revisen el historial antes de cerrar la partida para confirmar que no falte ningún juego registrado.`,
    `Si van a jugar revancha, exporten el respaldo JSON o CSV para conservar evidencia de la partida.`,
    `Promedio aproximado del ganador por ronda: <strong>${promedio}</strong> puntos.`,
    `Para torneos, mantengan la misma meta y agreguen una nota por mesa o ronda.`
  ];
}

function render(){
  if(!partida){
    pantallaSetup.classList.remove("hidden");
    pantallaPartida.classList.add("hidden");
    return;
  }
  pantallaSetup.classList.add("hidden");
  pantallaPartida.classList.remove("hidden");
  $("tituloPartida").textContent = partida.nota ? partida.nota : "Partida activa";
  $("subtituloPartida").textContent = `Creada: ${formatearFecha(partida.creada)} · ${partida.jugadores.length} jugadores`;
  $("estadoMeta").textContent = `Meta: ${partida.meta}`;
  renderMarcador();
  renderSelectGanador();
  renderHistorial();
  renderStats();
  renderInsights();
}

function renderMarcador(){
  const ordenados = ordenarJugadores();
  tablaPuntos.innerHTML = ordenados.map((j, index)=>{
    const porcentaje = Math.min(100, Math.round((j.puntos / partida.meta) * 100));
    const faltan = Math.max(0, partida.meta - j.puntos);
    const esGanador = j.puntos >= partida.meta;
    return `<article class="player-card ${esGanador ? "winner" : ""}">
      <div class="player-top">
        <div class="player-name">${escapar(j.nombre)}</div>
        <div class="player-rank">#${index+1}</div>
      </div>
      <div class="player-score">${j.puntos}</div>
      <div class="progress" aria-label="Avance ${porcentaje}%"><div class="bar" style="width:${porcentaje}%"></div></div>
      <div class="player-meta"><span>${porcentaje}% de la meta</span><span>${faltan} faltan</span></div>
    </article>`;
  }).join("");
}

function renderSelectGanador(){
  ganadorRonda.innerHTML = partida.jugadores.map(j => `<option value="${j.id}">${escapar(j.nombre)}</option>`).join("");
}

function renderHistorial(){
  if(!partida.rondas.length){
    historialBody.innerHTML = `<tr><td colspan="5">Todavía no hay juegos registrados.</td></tr>`;
    return;
  }
  historialBody.innerHTML = partida.rondas.map((r, index)=>`<tr>
    <td>${index+1}</td>
    <td>${escapar(r.jugador)}</td>
    <td><strong>${r.puntos}</strong></td>
    <td>${escapar(r.detalle || "-")}</td>
    <td>${formatearFecha(r.fecha)}</td>
  </tr>`).join("");
}

function renderStats(){
  const ordenados = ordenarJugadores();
  $("statLider").textContent = ordenados[0] ? `${ordenados[0].nombre} (${ordenados[0].puntos})` : "-";
  $("statRondas").textContent = partida.rondas.length;
  $("statMayor").textContent = partida.rondas.length ? Math.max(...partida.rondas.map(r=>Number(r.puntos||0))) : 0;
}

function deshacerUltimo(){
  if(!partida || !partida.rondas.length) return;
  if(!confirm("¿Deseas eliminar el último juego registrado?")) return;
  partida.rondas.pop();
  partida.terminada = false;
  mensajeGanador.classList.add("hidden");
  recalcularPuntos(); guardar(); render();
}

function reiniciar(){
  if(!confirm("¿Crear una nueva partida? Se borrará la partida actual del dispositivo. Exporta respaldo antes si deseas conservarla.")) return;
  partida = null;
  localStorage.removeItem(STORAGE_KEY);
  modalFinal.classList.add("hidden");
  mensajeGanador.classList.add("hidden");
  renderInputsJugadores(); render();
}

function descargarArchivo(nombre, contenido, tipo){
  const blob = new Blob([contenido], {type:tipo});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}
function exportarJSON(){if(partida) descargarArchivo(`domino-respaldo-${partida.id}.json`, JSON.stringify(partida,null,2), "application/json")}
function exportarCSV(){
  if(!partida) return;
  const filas = [["Juego","Ganador","Puntos","Detalle","Fecha"]];
  partida.rondas.forEach((r,i)=>filas.push([i+1,r.jugador,r.puntos,r.detalle||"",r.fecha]));
  const csv = filas.map(row => row.map(v => `"${String(v).replace(/"/g,'""')}"`).join(",")).join("\n");
  descargarArchivo(`domino-historial-${partida.id}.csv`, csv, "text/csv;charset=utf-8");
}

function importarJSON(event){
  const file = event.target.files?.[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try{
      const data = JSON.parse(reader.result);
      if(!data.jugadores || !Array.isArray(data.jugadores) || !Array.isArray(data.rondas)) throw new Error("Formato inválido");
      partida = data; recalcularPuntos(); guardar(); render(); alert("Respaldo importado correctamente.");
    }catch(error){alert("No se pudo importar el archivo JSON. Verifica que sea un respaldo válido.")}
    event.target.value = "";
  };
  reader.readAsText(file);
}

function cargarImagenEnCanvas(file){
  const img = new Image();
  const reader = new FileReader();
  reader.onload = () => {img.src = reader.result};
  img.onload = () => {
    const maxW = 1100;
    const escala = Math.min(1, maxW / img.width);
    canvasFoto.width = Math.round(img.width * escala);
    canvasFoto.height = Math.round(img.height * escala);
    const ctx = canvasFoto.getContext("2d", {willReadFrequently:true});
    ctx.clearRect(0,0,canvasFoto.width,canvasFoto.height);
    ctx.drawImage(img,0,0,canvasFoto.width,canvasFoto.height);
    canvasFoto.classList.remove("hidden");
    imagenActual = true;
    btnDetectarFoto.disabled = false;
    btnUsarFoto.disabled = true;
    puntosDetectados.textContent = 0;
  };
  reader.readAsDataURL(file);
}

function rgbToHsv(r,g,b){
  r/=255;g/=255;b/=255;
  const max=Math.max(r,g,b), min=Math.min(r,g,b), d=max-min;
  let h=0;
  if(d!==0){
    if(max===r) h=((g-b)/d)%6;
    else if(max===g) h=(b-r)/d+2;
    else h=(r-g)/d+4;
    h*=60;if(h<0) h+=360;
  }
  return {h, s:max===0?0:d/max, v:max};
}

function verificarEntornoClaro(
    data,
    x,
    y,
    w,
    h
){

    let suma = 0;
    let total = 0;

    const radio = 20;

    for(let yy=y-radio; yy<=y+radio; yy++){

        if(yy<0 || yy>=h){
            continue;
        }

        for(let xx=x-radio; xx<=x+radio; xx++){

            if(xx<0 || xx>=w){
                continue;
            }

            const i=(yy*w+xx)*4;

            const lum =
                (
                    0.2126*data.data[i] +
                    0.7152*data.data[i+1] +
                    0.0722*data.data[i+2]
                ) / 255;

            suma += lum;
            total++;
        }
    }

    const promedio = suma / total;

    return promedio > 0.65;
}

function detectarPuntosEnFoto(){
  if(!imagenActual) return;
  const ctx = canvasFoto.getContext("2d", {willReadFrequently:true});
  const w = canvasFoto.width, h = canvasFoto.height;
  const data = ctx.getImageData(0,0,w,h);
  const sensibilidad = Number($("sensibilidadFoto").value);

  // Paso 1: luminancia promedio de la foto, para adaptarnos a la iluminación real
  // (una foto bien iluminada y una en sombra no deben usar el mismo umbral fijo).
  let sumaLum = 0, muestras = 0;
  for(let y=0;y<h;y+=3){
    for(let x=0;x<w;x+=3){
      const i=(y*w+x)*4;
      sumaLum += (0.2126*data.data[i] + 0.7152*data.data[i+1] + 0.0722*data.data[i+2]) / 255;
      muestras++;
    }
  }
  const lumPromedio = muestras ? sumaLum/muestras : 0.5;

  // Los puntos de un dominó son negros: MUY oscuros y MUY poco saturados (neutros).
  // Antes se filtraba por saturación alta, lo cual excluía el negro por definición
  // (el negro casi no tiene saturación) y por eso nunca se contaban puntos reales.
  // sensibilidad alta = más estricto (solo tonos bien por debajo del promedio de la foto)
  // sensibilidad baja = más permisivo (acepta grises más claros, útil con fotos borrosas)
  const factorOscuridad = 0.78 - (sensibilidad/100) * 0.42; // sens 20 → ~0.69 · sens 80 → ~0.44
  const umbralOscuridad = lumPromedio * factorOscuridad;
  const umbralSaturacion = 0.25;

const mask = new Uint8Array(w*h);

for(let y=0; y<h; y++){
    for(let x=0; x<w; x++){

        const i=(y*w+x)*4;

        const r=data.data[i];
        const g=data.data[i+1];
        const b=data.data[i+2];

        const lum =
            (0.2126*r + 0.7152*g + 0.0722*b) / 255;

        const hsv = rgbToHsv(r,g,b);

        const esOscuro = lum <= umbralOscuridad;
        const esNeutro = hsv.s <= umbralSaturacion;

        const alrededorClaro =
            verificarEntornoClaro(
                data,
                x,
                y,
                w,
                h
            );

        if(
            esOscuro &&
            esNeutro &&
            alrededorClaro
        ){
            mask[y*w+x] = 1;
        }
    }
}

const visitado = new Uint8Array(w*h);
const componentes = [];
const qx = [];
const qy = [];

for(let y=0; y<h; y+=2){

    for(let x=0; x<w; x+=2){

        const idx = y*w+x;

        if(!mask[idx] || visitado[idx]){
            continue;
        }

        let minX=x;
        let maxX=x;
        let minY=y;
        let maxY=y;
        let area=0;

        qx.length=0;
        qy.length=0;

        qx.push(x);
        qy.push(y);

        visitado[idx]=1;

        while(qx.length){

            const cx=qx.pop();
            const cy=qy.pop();

            area++;

            if(cx<minX) minX=cx;
            if(cx>maxX) maxX=cx;

            if(cy<minY) minY=cy;
            if(cy>maxY) maxY=cy;

            const vecinos=[
                [cx+1,cy],
                [cx-1,cy],
                [cx,cy+1],
                [cx,cy-1]
            ];

            for(const [nx,ny] of vecinos){

                if(
                    nx<0 ||
                    ny<0 ||
                    nx>=w ||
                    ny>=h
                ){
                    continue;
                }

                const ni=ny*w+nx;

                if(
                    mask[ni] &&
                    !visitado[ni]
                ){
                    visitado[ni]=1;
                    qx.push(nx);
                    qy.push(ny);
                }
            }
        }

        const bw=maxX-minX+1;
        const bh=maxY-minY+1;

        const ratio = bw / bh;

        const areaMin =
            Math.max(
                20,
                (w*h)*0.00003
            );

        const areaMax =
            (w*h)*0.002;

        const circularidad =
            Math.abs(bw-bh);

        if(
            area >= areaMin &&
            area <= areaMax &&
            ratio > 0.75 &&
            ratio < 1.35 &&
            circularidad < 12 &&
            bw > 6 &&
            bh > 6
        ){


          const densidad = area / (bw * bh);

            if(densidad < 0.45){
           continue;
          }


            componentes.push({
                minX,
                maxX,
                minY,
                maxY,
                area,
                bw,
                bh,
                cx:(minX+maxX)/2,
                cy:(minY+maxY)/2
            });

        }
    }
}

  const filtrados = fusionarComponentesCercanos(componentes, Math.max(10, Math.min(w,h)*0.018));
  dibujarDeteccion(filtrados);
  puntosDetectados.textContent = filtrados.length;
  correccionFoto.value = filtrados.length;
  btnUsarFoto.disabled = false;
}

function fusionarComponentesCercanos(items, distancia){
  const usados = new Set();
  const salida = [];
  for(let i=0;i<items.length;i++){
    if(usados.has(i)) continue;
    let g = {...items[i]}; usados.add(i);
    for(let j=i+1;j<items.length;j++){
      if(usados.has(j)) continue;
      const d = Math.hypot(g.cx-items[j].cx, g.cy-items[j].cy);
      if(d < distancia){
        g.minX=Math.min(g.minX,items[j].minX); g.maxX=Math.max(g.maxX,items[j].maxX);
        g.minY=Math.min(g.minY,items[j].minY); g.maxY=Math.max(g.maxY,items[j].maxY);
        g.area+=items[j].area; g.cx=(g.cx+items[j].cx)/2; g.cy=(g.cy+items[j].cy)/2;
        usados.add(j);
      }
    }
    salida.push(g);
  }
  return salida;
}

function dibujarDeteccion(componentes){
  const ctx = canvasFoto.getContext("2d");
  ctx.save();
  ctx.lineWidth = Math.max(2, Math.round(canvasFoto.width/420));
  ctx.strokeStyle = "#22c55e";
  ctx.fillStyle = "rgba(34,197,94,.18)";
  componentes.forEach(c => {
    const r = Math.max(c.bw, c.bh)/2 + 4;
    ctx.beginPath(); ctx.arc(c.cx,c.cy,r,0,Math.PI*2); ctx.fill(); ctx.stroke();
  });
  ctx.restore();
}

function usarSumaFoto(){
  const puntos = Math.max(0, Number(correccionFoto.value || puntosDetectados.textContent || 0));
  puntosRonda.value = puntos;
  puntosRonda.focus();
}
function limpiarFoto(){
  imagenActual = null;
  canvasFoto.classList.add("hidden");
  const ctx = canvasFoto.getContext("2d");
  ctx.clearRect(0,0,canvasFoto.width,canvasFoto.height);
  fotoDomino.value = "";
  puntosDetectados.textContent = 0;
  correccionFoto.value = 0;
  btnDetectarFoto.disabled = true;
  btnUsarFoto.disabled = true;
}

window.addEventListener("beforeinstallprompt", (event)=>{
  event.preventDefault();
  deferredInstallPrompt = event;
  $("btnInstalar").classList.remove("hidden");
});
$("btnInstalar").addEventListener("click", async()=>{
  if(!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  $("btnInstalar").classList.add("hidden");
});

numJugadores.addEventListener("change", renderInputsJugadores);
formSetup.addEventListener("submit", iniciarPartida);
$("btnCargarDemo").addEventListener("click", nuevaPartidaDemo);
$("formRonda").addEventListener("submit", registrarRonda);
$("btnDeshacer").addEventListener("click", deshacerUltimo);
$("btnNuevaPartida").addEventListener("click", reiniciar);
$("btnFinalNueva").addEventListener("click", reiniciar);
$("btnContinuarPartida").addEventListener("click", ()=>modalFinal.classList.add("hidden"));
$("cerrarModal").addEventListener("click", ()=>modalFinal.classList.add("hidden"));
$("btnExportarJSON").addEventListener("click", exportarJSON);
$("btnExportarCSV").addEventListener("click", exportarCSV);
$("importarJSON").addEventListener("change", importarJSON);
fotoDomino.addEventListener("change", (e)=>{const file=e.target.files?.[0]; if(file) cargarImagenEnCanvas(file)});
btnDetectarFoto.addEventListener("click", detectarPuntosEnFoto);
btnUsarFoto.addEventListener("click", usarSumaFoto);
$("btnLimpiarFoto").addEventListener("click", limpiarFoto);

if("serviceWorker" in navigator){
  window.addEventListener("load",()=>navigator.serviceWorker.register("service-worker.js").catch(console.warn));
}
renderInputsJugadores();
cargar();
if(partida) recalcularPuntos();
render();


// PRO 2.0: estadísticas calculadas sin alterar la regla de puntuación.
function renderInsights(){
  const destino = $("insightsJugadores");
  if(!partida || !destino) return;
  const max = Math.max(1, ...partida.jugadores.map(j => j.puntos));
  destino.innerHTML = `<h3>◆ Rendimiento de la mesa</h3><div class="insight-grid">` + partida.jugadores.map(j => {
    const manos = partida.rondas.filter(r => r.jugadorId === j.id);
    const mejor = manos.length ? Math.max(...manos.map(r => Number(r.puntos)||0)) : 0;
    const promedio = manos.length ? (j.puntos / manos.length).toFixed(1) : "0";
    const porcentaje = Math.max(0,Math.min(100,Math.round(j.puntos/max*100)));
    return `<div class="insight-row"><div class="insight-label"><strong>${escapar(j.nombre)}</strong><span>${manos.length} manos · Mejor ${mejor} · Prom. ${promedio}</span></div><div class="insight-track"><div style="width:${porcentaje}%"></div></div></div>`;
  }).join("") + `</div>`;
}
function mostrarToast(mensaje){
  const el = $("toast"); if(!el) return;
  el.textContent = mensaje; el.classList.remove("hidden");
  clearTimeout(mostrarToast.timer);
  mostrarToast.timer = setTimeout(() => el.classList.add("hidden"), 2500);
}
function editarUltima(){
  if(!partida || !partida.rondas.length){alert("Todavía no hay manos registradas.");return}
  const ultima = partida.rondas[partida.rondas.length - 1];
  const entrada = prompt(`Editar puntos de la última mano (${ultima.jugador}). Valor actual: ${ultima.puntos}`, String(ultima.puntos));
  if(entrada === null) return;
  if(!/^\d+$/.test(entrada.trim()) || !Number.isSafeInteger(Number(entrada)) || Number(entrada)>1000000){alert("Escribe un número entero entre 0 y 1,000,000.");return}
  if(!confirm(`¿Cambiar ${ultima.puntos} por ${Number(entrada)} puntos para ${ultima.jugador}?`)) return;
  ultima.puntos = Number(entrada);
  ultima.editada = new Date().toISOString();
  partida.terminada = false;
  $("mensajeGanador").classList.add("hidden");
  $("modalFinal").classList.add("hidden");
  recalcularPuntos();
  guardar(); render();
  const lider = ordenarJugadores()[0];
  if(lider && lider.puntos >= partida.meta) revisarGanador(lider);
  guardar();
  mostrarToast("Última mano corregida");
}
$("btnEditarUltima").addEventListener("click", editarUltima);
document.querySelectorAll("[data-points]").forEach(b => b.addEventListener("click", () => {
  const actual = Number(puntosRonda.value || 0);
  puntosRonda.value = Math.min(1000000, Math.max(0,actual) + Number(b.dataset.points));
  puntosRonda.focus();
}));
