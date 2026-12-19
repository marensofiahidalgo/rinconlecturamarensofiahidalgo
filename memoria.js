'use strict';

// Las cuatro historias comparten tablero, sonidos y puntuación.
// Cada página define sus parejas, mensajes, colores y tono inicial.
const tablero = document.querySelector('#tablero');
const estrellas = document.querySelector('#estrellas');
const mensaje = document.querySelector('#mensaje');
const modal = document.querySelector('dialog');
const sonido = document.querySelector('#sonido');
let primera;
let parejas = 0;
let espera;
let sonidoActivo = true;
let audioCtx;

function tocarSonido(tipo) {
  if (!sonidoActivo) return;
  try {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    const ahora = audioCtx.currentTime;

    if (tipo === 'voltear') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(tono, ahora);
      osc.frequency.exponentialRampToValueAtTime(tono + 200, ahora + 0.1);
      gain.gain.setValueAtTime(0.15, ahora);
      gain.gain.exponentialRampToValueAtTime(0.01, ahora + 0.1);
      osc.start(ahora);
      osc.stop(ahora + 0.1);
    } else if (tipo === 'acierto') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, ahora);
      osc.frequency.setValueAtTime(659.25, ahora + 0.1);
      osc.frequency.setValueAtTime(783.99, ahora + 0.2);
      gain.gain.setValueAtTime(0.2, ahora);
      gain.gain.exponentialRampToValueAtTime(0.01, ahora + 0.4);
      osc.start(ahora);
      osc.stop(ahora + 0.4);
    } else if (tipo === 'error') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(300, ahora);
      osc.frequency.linearRampToValueAtTime(220, ahora + 0.2);
      gain.gain.setValueAtTime(0.12, ahora);
      gain.gain.exponentialRampToValueAtTime(0.01, ahora + 0.2);
      osc.start(ahora);
      osc.stop(ahora + 0.2);
    } else if (tipo === 'victoria') {
      const notas = [523.25, 659.25, 783.99, 1046.50];
      notas.forEach((freq, i) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = 'triangle';
        o.connect(g);
        g.connect(audioCtx.destination);
        o.frequency.setValueAtTime(freq, ahora + i * 0.12);
        g.gain.setValueAtTime(0.2, ahora + i * 0.12);
        g.gain.exponentialRampToValueAtTime(0.01, ahora + i * 0.12 + 0.35);
        o.start(ahora + i * 0.12);
        o.stop(ahora + i * 0.12 + 0.35);
      });
    }
  } catch (e) {}
}

sonido.onclick = () => {
  sonidoActivo = !sonidoActivo;
  sonido.textContent = sonidoActivo ? '🔊' : '🔇';
  sonido.title = sonidoActivo ? 'Desactivar sonido' : 'Activar sonido';
  sonido.setAttribute('aria-label', sonido.title);
};

function mezclar(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

function iniciarJuego() {
  clearTimeout(espera);
  espera = primera = null;
  parejas = 0;
  modal.close();
  tablero.replaceChildren();
  estrellas.replaceChildren();
  mensaje.textContent = '¡Encuentra todas las parejas!';
  elementosCuento.forEach(() => {
    const estrella = document.createElement('span');
    estrella.textContent = '★';
    estrellas.append(estrella);
  });
  estrellas.setAttribute('aria-label', '0 de 6 parejas');
  const mazo = mezclar([...elementosCuento, ...elementosCuento]);
  mazo.forEach((item,i) => {
    const carta = document.createElement('button');
    carta.className = 'carta';
    carta.dataset.id = item.id;
    carta.dataset.pos = 'Carta ' + (i + 1);
    carta.setAttribute('aria-label', carta.dataset.pos);
    carta.innerHTML = '<span class="cara reverso"></span><span class="cara frente"><span>' +
      item.emoji + '</span>' + item.nombre + '</span>';
    carta.onclick = () => voltearCarta(carta, item);
    tablero.append(carta);
  });
}

function voltearCarta(carta, item) {
  if (espera || carta.classList.contains('volteada')) return;
  tocarSonido('voltear');
  carta.classList.add('volteada');
  carta.setAttribute('aria-label', carta.dataset.pos + ', ' + item.nombre);
  mensaje.textContent = item.nombre;
  if (!primera) {
    primera = carta;
    return;
  }
  const par = [primera, carta];
  const coincide = primera.dataset.id === item.id;
  primera = null;
  espera = setTimeout(() => {
    espera = null;
    if (coincide) {
      tocarSonido('acierto');
      par.forEach(c => {
        c.classList.add('encontrada');
        c.setAttribute('aria-disabled', 'true');
        c.tabIndex = -1;
      });
      estrellas.children[parejas++].classList.add('activa');
      estrellas.setAttribute('aria-label', parejas + ' de 6 parejas');
      mensaje.textContent = frasesAnimo[Math.floor(Math.random() * frasesAnimo.length)];
      if (window.parent !== window) {
        window.parent.postMessage({
          tipo: 'puntos', juego: document.body.dataset.juego, puntos: parejas
        }, location.protocol === 'file:' ? '*' : location.origin);
      }
      if (parejas === elementosCuento.length) espera = setTimeout(finalizarJuego, 400);
    } else {
      tocarSonido('error');
      mensaje.textContent = '¡Prueba otra pareja!';
      par.forEach(c => {
        c.classList.remove('volteada');
        c.setAttribute('aria-label', c.dataset.pos);
      });
    }
  }, coincide ? 350 : 1050);
}

function finalizarJuego() {
  espera = null;
  tocarSonido('victoria');
  modal.showModal();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < 36; i++) {
    const confeti = document.createElement('div');
    confeti.className = 'confeti';
    confeti.style.left = Math.random() * 100 + '%';
    confeti.style.backgroundColor = colores[Math.floor(Math.random() * colores.length)];
    confeti.style.animationDelay = Math.random() * .65 + 's';
    modal.append(confeti);
    setTimeout(() => confeti.remove(), 2600);
  }
}

document.querySelector('#reiniciar').onclick = iniciarJuego;
document.querySelector('#repetir').onclick = () => {
  iniciarJuego();
  tablero.firstElementChild.focus();
};
iniciarJuego();
