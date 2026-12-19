'use strict';

const buscar = (selector, raiz = document) => raiz.querySelector(selector);
const todos = (selector, raiz = document) => [...raiz.querySelectorAll(selector)];
const reducir = matchMedia('(prefers-reduced-motion: reduce)');
const menu = buscar('#menu');
const menuBtn = buscar('#menu-toggle');
const biblioteca = buscar('#biblioteca');
const tarjetas = todos('.tarjeta', biblioteca);
const portada = buscar('#portada');
const marco = buscar('#frame-juego');
const paginas = todos('main > .pagina');
const destinos = {
  juego1: 'juego1-gagones-quiz.html',
  juego2: 'juego2-gagones-ordenar.html',
  juego3: 'juego3-virgen-memoria.html',
  juego4: 'juego4-caballero-salon.html'
};

function leer(clave, reserva) {
  try { return JSON.parse(localStorage.getItem(clave)) ?? reserva; }
  catch { return reserva; }
}

function persistir(clave, datos) {
  try { localStorage.setItem(clave, JSON.stringify(datos)); } catch {}
}

function rotular(boton, texto) {
  boton.setAttribute('aria-label', texto);
  boton.title = texto;
}

function tema() {
  const noche = document.body.classList.contains('dark-mode');
  rotular(buscar('#dark-toggle'), noche ? 'Activar modo claro' : 'Activar modo oscuro');
}

buscar('#dark-toggle').onclick = () => {
  persistir('darkMode', document.body.classList.toggle('dark-mode'));
  tema();
};
tema();

function mostrarMenu(abierto) {
  menu.classList.toggle('abierto', abierto);
  menuBtn.setAttribute('aria-expanded', abierto);
}
menuBtn.onclick = () => mostrarMenu(!menu.classList.contains('abierto'));
document.addEventListener('click', e => {
  if (!menuBtn.contains(e.target)) mostrarMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.classList.contains('abierto')) {
    mostrarMenu(false);
    menuBtn.focus();
  }
});
document.addEventListener('focusin', e => {
  if (!e.target.closest('.cabecera')) mostrarMenu(false);
});

// Luciérnagas sobre las páginas del libro. Se detienen al salir de la portada.
const luz = buscar('.luciernagas');
const pausa = buscar('#animacion');
const inicio = buscar('#inicio');
let enPantalla = true;
let pausada = leer('lucesPausadas', false);

function movimiento() {
  inicio.classList.toggle('pausada', pausada || !enPantalla || document.hidden);
  rotular(pausa, pausada ? 'Reanudar animación' : 'Pausar animación');
}
for (let n = 0; n < 27; n++) {
  const punto = document.createElement('span');
  const x = 39 + Math.random() * 58;
  punto.style.left = x + '%';
  punto.style.top = (12 + Math.random() * 80) + '%';
  punto.style.setProperty('--tam', (1.3 + Math.random() * 2.4) + 'px');
  punto.style.setProperty('--vaiven', (Math.random() * 52 - 26) + 'px');
  punto.style.setProperty('--duracion', (3.6 + Math.random() * 4) + 's');
  punto.style.setProperty('--retraso', Math.random() * -8 + 's');
  luz.append(punto);
}
pausa.onclick = () => {
  pausada = !pausada;
  persistir('lucesPausadas', pausada);
  movimiento();
};
document.addEventListener('visibilitychange', movimiento);
movimiento();
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entrada]) => {
    enPantalla = entrada.isIntersecting;
    movimiento();
  }).observe(inicio);

  const revelar = new IntersectionObserver(entradas => {
    entradas.filter(e => e.isIntersecting).forEach(({target}, i) => {
      target.style.setProperty('--demora', i * 65 + 'ms');
      target.classList.add('aparece');
      revelar.unobserve(target);
    });
  });
  todos('.tarjeta').forEach(t => revelar.observe(t));
}

// Favoritos compartidos entre las portadas y las fichas.
const guardados = leer('cuentosFavoritos', []);
const favoritos = new Set(Array.isArray(guardados) ? guardados : []);
let filtrar = false;
function actualizarBiblioteca() {
  todos('.guardar').forEach(b => {
    const marcado = favoritos.has(b.closest('[data-cuento]').dataset.cuento);
    b.setAttribute('aria-pressed', marcado);
    b.title = marcado ? 'Quitar de favoritos' : 'Guardar en favoritos';
  });
  tarjetas.forEach(t => { t.hidden = filtrar && !favoritos.has(t.dataset.cuento); });
  buscar('#vacio').hidden = tarjetas.some(t => !t.hidden);
  buscar('#todos').setAttribute('aria-pressed', !filtrar);
  buscar('#favoritos').setAttribute('aria-pressed', filtrar);
}

todos('.guardar').forEach(b => {
  b.onclick = () => {
    const id = b.closest('[data-cuento]').dataset.cuento;
    if (favoritos.has(id)) favoritos.delete(id);
    else favoritos.add(id);
    persistir('cuentosFavoritos', [...favoritos]);
    actualizarBiblioteca();
    if (b.closest('[hidden]')) buscar('#favoritos').focus({preventScroll:true});
  };
});
buscar('#favoritos').onclick = () => { filtrar = true; actualizarBiblioteca(); };
buscar('#todos').onclick = buscar('#ver-todos').onclick = () => {
  filtrar = false;
  actualizarBiblioteca();
  buscar('#todos').focus({preventScroll:true});
};
actualizarBiblioteca();

let anterior;
buscar('#sorpresa').onclick = e => {
  const opciones = tarjetas.filter(t => t !== anterior);
  anterior = opciones[Math.floor(Math.random() * opciones.length)];
  ir(anterior.dataset.cuento, e.detail !== 0);
};

// Los juegos conservan su mejor número de parejas, incluso si se vuelve a jugar.
const registros = leer('puntos_juegos', {});
const puntos = Object.fromEntries(Object.keys(destinos).map(id => {
  const valor = registros[id];
  return [id, Number.isInteger(valor) && valor >= 0 && valor <= 6 ? valor : 0];
}));
const nombreJuego = id => buscar('#menu-juegos a[href="#' + id + '"] h2').textContent;
function pintarPuntos() {
  buscar('#puntos-display').textContent = Object.values(puntos).reduce((a,b) => a+b, 0);
  const lista = buscar('#ranking-lista');
  lista.replaceChildren();
  for (const id of Object.keys(puntos).sort((a,b) => puntos[b] - puntos[a])) {
    const fila = document.createElement('li');
    const barra = document.createElement('progress');
    barra.max = 6;
    barra.value = puntos[id];
    barra.setAttribute('aria-label', nombreJuego(id));
    const resultado = document.createElement('strong');
    resultado.textContent = puntos[id] + ' / 6';
    fila.append(nombreJuego(id), barra, resultado);
    lista.append(fila);
  }
}
pintarPuntos();
window.addEventListener('message', e => {
  const archivoLocal = location.protocol === 'file:' && e.origin === 'null';
  if (e.source !== marco.contentWindow || (!archivoLocal && e.origin !== location.origin)) return;
  const {tipo, juego, puntos: valor} = e.data || {};
  if (tipo !== 'puntos' || !juego || juego !== marco.dataset.juego || !Number.isInteger(valor)) return;
  if (valor <= puntos[juego] || valor > 6) return;
  puntos[juego] = valor;
  persistir('puntos_juegos', puntos);
  pintarPuntos();
});

function mostrarJuego(id) {
  const jugar = Object.hasOwn(destinos, id);
  buscar('#salon').hidden = jugar;
  buscar('#zona-juego').hidden = !jugar;
  if (jugar && marco.dataset.juego !== id) {
    marco.dataset.juego = id;
    marco.title = nombreJuego(id);
    marco.src = destinos[id];
  } else if (!jugar && marco.dataset.juego) {
    delete marco.dataset.juego;
    marco.removeAttribute('src');
  }
}

// YouTube solamente se conecta al pulsar «Ver video».
const flotante = buscar('#reproductor-flotante');
const cajaFlotante = buscar('#yt-flotante');
let apiYT;
let reproduccion;

function cargarApi() {
  if (!apiYT) {
    apiYT = new Promise(resolve => {
      if (window.YT?.Player) return resolve(window.YT);
      const script = document.createElement('script');
      window.onYouTubeIframeAPIReady = () => resolve(window.YT);
      script.onerror = () => resolve(null);
      script.src = 'https://www.youtube.com/iframe_api';
      document.head.append(script);
      setTimeout(() => resolve(null), 4500);
    });
  }
  return apiYT;
}

function detenerVideo() {
  if (!reproduccion) return;
  const {player, caja, caratula} = reproduccion;
  reproduccion = null;
  player?.destroy?.();
  if (caja === cajaFlotante) {
    caja.replaceChildren();
    flotante.hidden = true;
  } else {
    caja.replaceChildren(caratula);
  }
}

async function reproducir(caja, video, titulo, inicio = 0) {
  detenerVideo();
  const actual = {caja, video, titulo, caratula: caja.firstElementChild};
  reproduccion = actual;
  caja.replaceChildren();
  if (caja === cajaFlotante) {
    buscar('#titulo-flotante').textContent = titulo;
    flotante.hidden = false;
  }
  const api = await cargarApi();
  if (actual !== reproduccion) return;
  const start = Math.floor(inicio);
  if (!api) {
    const iframe = document.createElement('iframe');
    iframe.src = 'https://www.youtube.com/embed/' + video + '?autoplay=1&playsinline=1&rel=0&start=' + start;
    iframe.title = titulo;
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    caja.append(iframe);
    return;
  }
  const destino = document.createElement('div');
  caja.append(destino);
  actual.player = new api.Player(destino, {
    videoId: video,
    playerVars: { autoplay: 1, rel: 0, playsinline: 1, start },
    events: {
      onReady: e => {
        if (actual !== reproduccion) return;
        e.target.getIframe().title = titulo;
        e.target.playVideo();
      }
    }
  });
}

function flotarAlSalir(pagina) {
  if (!reproduccion) return;
  const {caja, player, video, titulo} = reproduccion;
  if (caja === cajaFlotante || pagina.contains(caja)) return;
  if ([1,3].includes(player?.getPlayerState?.())) {
    reproducir(cajaFlotante, video, titulo, player.getCurrentTime());
  } else detenerVideo();
}
buscar('button', flotante).onclick = detenerVideo;
todos('.video-yt').forEach(caja => {
  caja.onclick = e => {
    if (!e.target.closest('.yt-portada') || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    reproducir(caja, caja.dataset.yt, caja.dataset.titulo);
  };
});
todos('[data-video]').forEach(b => {
  b.onclick = () => {
    ir(b.dataset.video, false);
    const caja = buscar('.video-yt', document.getElementById(b.dataset.video));
    caja.scrollIntoView({block: 'center'});
    reproducir(caja, caja.dataset.yt, caja.dataset.titulo);
  };
});

// Enlaces internos. Los identificadores originales siguen funcionando al compartirlos.
const comunidad = buscar('#comunidad');
const escuela = buscar('#unidad-educativa');
const altoBarra = buscar('.cabecera');
const subir = buscar('#btn-arriba');
const barra = buscar('#scroll-progress');
const tituloInicial = document.title;
function marcar(nav, id) {
  todos('a', nav).forEach(a => {
    if (a.hash === '#' + id) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
}
function actualizarScroll() {
  const maximo = document.documentElement.scrollHeight - innerHeight;
  barra.style.transform = 'scaleX(' + (maximo > 0 ? scrollY / maximo : 0) + ')';
  subir.hidden = scrollY < 380;
  if (!portada.hidden) {
    const enBiblioteca = biblioteca.getBoundingClientRect().top <= altoBarra.offsetHeight + 50
      || (maximo > 0 && scrollY >= maximo - 2);
    marcar(menu, enBiblioteca ? 'biblioteca' : 'inicio');
  }
}
let pendiente = false;
function alDesplazar() {
  if (pendiente) return;
  pendiente = true;
  requestAnimationFrame(() => { pendiente = false; actualizarScroll(); });
}
window.addEventListener('scroll', alDesplazar, {passive: true});
window.addEventListener('resize', alDesplazar);
subir.onclick = e => {
  if (!portada.hidden) ir('inicio', e.detail !== 0);
  else window.scrollTo({top:0,behavior: reducir.matches || !e.detail ? 'instant' : 'smooth'});
};

function mostrarDestino(id, suave = false) {
  const nodo = document.getElementById(id);
  const pagina = Object.hasOwn(destinos, id) ? buscar('#juegos') : nodo?.closest('.pagina') || portada;
  const misma = !pagina.hidden;
  flotarAlSalir(pagina);
  paginas.forEach(p => { p.hidden = p !== pagina; });
  mostrarJuego(id);
  mostrarMenu(false);
  const calasanz = id === 'unidad-educativa';
  escuela.hidden = !calasanz;
  buscar('#parroquia').hidden = calasanz;
  marcar(buscar('.local'), calasanz ? 'unidad-educativa' : 'comunidad');
  marcar(menu, pagina.classList.contains('cuento') ? 'biblioteca' : pagina.id);

  todos('iframe[data-src]', pagina).forEach(f => {
    if (f.closest('[hidden]')) return;
    f.src = f.dataset.src;
    f.removeAttribute('data-src');
  });
  const titulo = Object.hasOwn(destinos, id) ? nombreJuego(id)
    : buscar('h1', calasanz ? escuela : pagina)?.textContent;
  document.title = pagina === portada ? tituloInicial : titulo + ' · Raíces de Loja';

  const ancla = nodo === biblioteca || nodo?.classList.contains('libro');
  const objetivo = ancla ? nodo : pagina;
  const behavior = suave && misma && !reducir.matches ? 'smooth' : 'instant';
  if (ancla) nodo.scrollIntoView({behavior});
  else window.scrollTo({top: 0, behavior});
  if (suave || location.hash) {
    objetivo.tabIndex = -1;
    objetivo.focus({preventScroll: true});
  }
  actualizarScroll();
}

function ir(id, suave) {
  if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
  mostrarDestino(id, suave);
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  if (a.classList.contains('salto')) {
    buscar('main').focus({preventScroll: true});
    window.scrollTo(0, 0);
    return;
  }
  ir(a.hash.slice(1), e.detail !== 0);
});
history.scrollRestoration = 'manual';
window.addEventListener('popstate', () => mostrarDestino(location.hash.slice(1)));
mostrarDestino(location.hash.slice(1));

// Compartir la dirección de la vista actual.
const dialogo = buscar('#modal-compartir');
const direccion = buscar('input', dialogo);
const resultado = buscar('[role="status"]', dialogo);
buscar('#btn-compartir').onclick = () => {
  resultado.textContent = '';
  direccion.value = location.href;
  const url = encodeURIComponent(location.href);
  const texto = encodeURIComponent(document.title);
  buscar('#whatsapp').href = 'https://wa.me/?text=' + texto + '%20' + url;
  buscar('#facebook').href = 'https://www.facebook.com/sharer/sharer.php?u=' + url;
  buscar('#twitter').href = 'https://twitter.com/intent/tweet?text=' + texto + '&url=' + url;
  dialogo.showModal();
};
buscar('#copiar').onclick = async () => {
  try {
    await navigator.clipboard.writeText(direccion.value);
    resultado.textContent = 'Enlace copiado';
  } catch {
    direccion.select();
    resultado.textContent = 'Selecciona «Copiar» para guardar el enlace.';
  }
};
dialogo.addEventListener('click', e => {
  if (e.target !== dialogo) return;
  const r = dialogo.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialogo.close();
});
