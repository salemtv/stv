(()=>{
if('scrollRestoration' in history) history.scrollRestoration = 'manual';
const $=s=>document.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],LS=localStorage;
const J=(k,d)=>{try{return JSON.parse(LS.getItem(k))??d}catch{return d}},S=(k,v)=>{try{LS.setItem(k,JSON.stringify(v))}catch{}};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const hue=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))%360;return h};
const isCol=s=>/^(#|rgb|hsl)/i.test(s||'');
// Los íconos se muestran solo cuando la fuente ya cargó (así no aparece el texto del ícono)
const fi=()=>document.documentElement.classList.add('fi');Promise.race([document.fonts.load("300 24px 'Material Symbols Outlined'"),new Promise(r=>setTimeout(r,3000))]).then(fi,fi);
// MODO TV: se activa solo en televisores (Android TV, Google TV, Fire TV, Tizen, webOS, Vidaa, Sony, Philips...) por su sistema/navegador.
// Se puede forzar en el .env (MODO_TV=si|no|auto) o con ?tv=1 / ?tv=0 en el link (se recuerda en el dispositivo).
const TVUA=/Android ?TV|GoogleTV|Google TV|Chromecast|SHIELD|BRAVIA|AFT[A-Z]|MiBOX|MI BOX|SMART-?TV|SmartTV|Tizen|Web0S|webOS|NetCast|HbbTV|VIDAA|Viera|SonyDTV|NETTV|Philips|Hisense|Roku|CrKey|\bTV\b/i;
let TV=false;
const applyTV=E=>{const q=new URLSearchParams(location.search).get('tv');if(q!==null)LS.setItem('stv:tv',q);const o=LS.getItem('stv:tv'),m=String(E.MODO_TV||'auto').toLowerCase();TV=o==='1'||(o!=='0'&&(m==='si'||(m!=='no'&&TVUA.test(navigator.userAgent))));document.documentElement.classList.toggle('tv',TV)};
applyTV({});
const fcs=e=>{if(TV&&e)e.focus()};// el foco programático solo existe en TV (así no aparece el aro en celulares)
try{window.tizen?.tvinputdevice?.registerKeyBatch?.(['MediaPlayPause','MediaPlay','MediaPause','MediaStop','MediaFastForward','MediaRewind'])}catch{}
// AQUÍ EDITA COLORES PREDETERMINADOS POR TIPO (cualquier otro tipo recibe un color fijo automático)
const TC={pelicula:'#D9232E',serie:'#6d8bff',canal:'#22A69D',novela:'#f06bb5',musical:'#ffc247',documental:'#a47bff',anime:'#ff8a3d',deporte:'#4cd964'};
// AQUÍ EDITA SEGUNDOS PARA OCULTAR LA BARRA DEL REPRODUCTOR
const OCULTAR_MS=5000;
// AQUÍ EDITA: máximo de artículos por fila en el inicio (el siguiente es la tarjeta "+N ver todo")
const LIM=8;
// AQUÍ EDITA: máximo de destacados en el carrusel de arriba
const HERO=6;
// AQUÍ EDITA ÍCONOS POR TIPO (Material Symbols); cualquier otro tipo usa 'category'
const TI={pelicula:'movie',serie:'tv',canal:'live_tv',novela:'auto_stories',musical:'music_note',documental:'public',anime:'animation',deporte:'sports_soccer'};
// El orden de TI define el orden de las pestañas de la barra (primero película, luego serie, canal...)
const tk=t=>{const n=norm(t);return[n,n.slice(0,-1),n.slice(0,-2)].find(k=>k in TI)};
const rank=t=>{const i=Object.keys(TI).indexOf(tk(t));return i<0?99:i};
const ticon=t=>{const n=norm(t);return TI[n]||TI[n.slice(0,-1)]||TI[n.slice(0,-2)]||'category'};
const tcol=t=>{const n=norm(t);return TC[n]||TC[n.slice(0,-1)]||TC[n.slice(0,-2)]||`hsl(${hue(n)} 70% 62%)`};
const icol=it=>it.color||tcol(it.tipo);
let ENV={},ITEMS=[],BY={},TIPO='',cur,sel,cid,LP,ht,tm,rs,HL,PT=0,pk=0,ev,bad=0,SY=0,DIRTY=0,TS=J('stv:ts',{}),REC=J('stv:rec',[]),NEW=J('stv:new',[]);
let ESPECIALES = [];
let FIDX=J('stv:fidx',{});
let DC=J('stv:dc',{}),FAV=J('stv:fav',[]),PR=J('stv:pr',{}),LAST=J('stv:last',{}),OPT=J('stv:opt',{}),DREF;

// AQUÍ EDITA: títulos bonitos de las filas por género (clave = género normalizado: sin acentos, minúsculas)
const TIT={
 'accion':'Adrenalina en cada segundo',
 'aventura':'Lo extraordinario comienza aquí',
 'animacion':'La magia cobra vida',
 'anime':'Amantes del anime',
 'belica':'Historias marcadas por la guerra',
 'biografia':'Una vida puede cambiar la historia',
 'cine negro':'Misterios en blanco y negro',
 'ciencia ficcion':'Más allá de lo que conocemos',
 'comedia':'Porque reír también es necesario',
 'concurso':'Como jugar en casa',
 'cortometraje':'Para ver en un ratito',
 'crimen':'Cada secreto esconde una verdad',
 'deporte':'Más que un juego, una pasión',
 'documental':'El mundo contado desde otra perspectiva',
 'drama':'Historias que dejan huella',
 'familiar':'La magia de estar en familia',
 'fantasia':'Mundos más allá de la imaginación',
 'historia':'Momentos que marcaron el mundo',
 'horror':'No todos los miedos son imaginarios',
 'misterio':'Descubre lo que nadie puede explicar',
 'musica':'Para los amantes de la música',
 'musical':'Para cantar y bailar',
 'noticias':'La actualidad al instante',
 'reality':'Vidas reales, historias extraordinarias',
 'romance':'El amor en todas sus formas',
 'suspenso':'Nada es lo que parece',
 'talk show':'Para escuchar y conversar',
 'terror':'¿Te atreves a apagar la luz?',
 'western':'Leyendas del viejo oeste',
 'adultos':'Emociones sin filtros'
};

// Código de acceso: al desbloquear se quita el foco y se vuelve arriba, para que la página se vea igual que sin código
const tok=()=>btoa(unescape(encodeURIComponent(ENV.CODIGO)));
function gate(){return new Promise(ok=>{
 const g=$('#gate'),f=$('#gf'),i=$('#gc'),m=$('#gm'),fc=()=>i.focus({preventScroll:true});
 g.hidden=false;document.body.style.overflow='hidden';fc();
 i.maxLength=String(ENV.CODIGO).length;i.oninput=()=>{i.value=i.value.replace(/\D/g,'')};i.onpaste=i.ondrop=e=>e.preventDefault();// solo números y sin pegar
 $('#gs').onclick=()=>{const p=i.type==='password';i.type=p?'text':'password';$('#gs .ms').textContent=p?'visibility_off':'visibility';fc()};
 f.onsubmit=e=>{e.preventDefault();
  if(i.value.trim()===ENV.CODIGO){LS.setItem('stv:ok',tok());i.blur();g.classList.add('out');document.body.style.overflow='';scrollTo(0,0);setTimeout(()=>{g.hidden=true},400);ok()}
  else{i.value='';m.textContent='Código incorrecto';m.className='err';f.classList.remove('shake');void f.offsetWidth;f.classList.add('shake');fc()}}
})}
// ===== Datos automáticos con TMDB por el código "imdb": solo rellena lo que falte; lo escrito a mano en el JSON siempre gana =====
// Rellena: título en español, título original, sinopsis en español, géneros, año, duración, reparto y director.
// TMDB no da la puntuación de IMDb, pero da su propio vote_average (que es válido para el proyecto).
let MT = J('stv:meta', {});
// Sube este número cada vez que quieras forzar la recarga de datos de la API en todos los dispositivos
const META_V = 4;
if (J('stv:metaV', 0) !== META_V) {
    LS.removeItem('stv:meta');
    LS.removeItem('stv:im');
    LS.removeItem('stv:dc');
    S('stv:metaV', META_V);
}
const empty = v => v == null || v === '' || (Array.isArray(v) && !v.length);
const vig = c => c && Date.now() - c.t < 6048e5;

// Clave de TMDB (soporta API Key v3 o Token v4)
const tmdbKey = () => String(ENV.TMDB_KEY || '').trim();
const tmdbToken = () => String(ENV.TMDB_TOKEN || '').trim();

// Llamada base a TMDB (usa Token si está, sino API Key)
async function tmdbFetch(path) {
    const token = tmdbToken();
    const key = tmdbKey();
    if (!token && !key) return null;
    
    const url = `https://api.themoviedb.org/3${path}${path.includes('?') ? '&' : '?'}language=es-MX`;
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const finalUrl = key && !token ? `${url}&api_key=${encodeURIComponent(key)}` : url;
    
    try {
        const r = await fetch(finalUrl, { headers });
        if (!r.ok) return null;
        return await r.json();
    } catch {
        return null;
    }
}

// Busca una película/serie por su ID de IMDb
async function tmdbFind(imdbId) {
    const d = await tmdbFetch(`/find/${encodeURIComponent(imdbId)}?external_source=imdb_id`);
    if (!d) return null;
    if (d.movie_results && d.movie_results[0]) return { kind: 'movie', id: d.movie_results[0].id };
    if (d.tv_results && d.tv_results[0]) return { kind: 'tv', id: d.tv_results[0].id };
    return null;
}
// Agrupa las clasificaciones de TMDB al esquema de la app: A, PG, +14, +18
const agruparClasificacion = (c) => {
    if (!c) return '';
    const s = String(c).trim().toUpperCase();
    // A (Apto para todo público / niños)
    if (['G', 'TV-G', 'TV-Y', 'TV-Y7', 'U', 'ATP', 'T'].includes(s)) return 'A';
    // PG (Guía de padres / niños acompañados)
    if (['PG', 'TV-PG', 'GP', '10', '12'].includes(s)) return 'PG';
    // +14 (Adolescentes)
    if (['PG-13', 'TV-14', '13', '14', '15', '16'].includes(s)) return '+14';
    // +18 (Adultos / restringido)
    if (['R', 'NC-17', 'TV-MA', '18', 'X', 'XXX', 'M'].includes(s)) return '+18';
    // Si no coincide con ninguno, lo dejamos tal cual
    return c;
};
// Obtiene los datos completos de una película/serie
async function tmdbDetail(imdbId) {
    const found = await tmdbFind(imdbId);
    if (!found) return null;
    
    const d = await tmdbFetch(`/${found.kind}/${found.id}?append_to_response=credits,images,release_dates,content_ratings&include_image_language=es,en,null`);
    if (!d || !d.id) return null;
    
    // Elegir la mejor imagen (preferir español)
    const pick = (arr, pref) => {
        if (!arr || !arr.length) return '';
        const a = arr.find(x => x.iso_639_1 === pref) || arr.find(x => x.iso_639_1 === 'en') || arr[0];
        return a ? a.file_path : '';
    };
    
    const im = d.images || {};
    const crew = (d.credits && d.credits.crew) || [];
    const cast = (d.credits && d.credits.cast) || [];
    
    // Escritores (guionistas): Screenplay, Writer, Story
const escritores = [...new Set(
    crew.filter(c => /^(Screenplay|Writer|Story)$/.test(c.job)).map(c => c.name)
)].slice(0, 3);

// Fecha exacta de estreno (release_date / first_air_date en formato YYYY-MM-DD)
const fecha = d.release_date || d.first_air_date || '';
    
    const TMI = 'https://image.tmdb.org/t/p/';
    const SIZE = ENV.TMDB_IMG || 'w500';
    const ORIG = 'original';
    
    const poster = pick(im.posters, 'es') || d.poster_path;
    const backdrop = pick(im.backdrops, 'es') || d.backdrop_path;
    const logo = pick(im.logos, 'es');
    
    // Extraer la clasificación por edad
let clasificacion = '';
if (d.release_dates && d.release_dates.results) {
    const pais = d.release_dates.results.find(r => r.iso_3166_1 === 'ES') || d.release_dates.results.find(r => r.iso_3166_1 === 'MX') || d.release_dates.results[0];
    if (pais && pais.release_dates && pais.release_dates[0]) {
        clasificacion = pais.release_dates[0].certification || '';
    }
}
if (!clasificacion && d.content_ratings && d.content_ratings.results) {
    const pais = d.content_ratings.results.find(r => r.iso_3166_1 === 'ES') || d.content_ratings.results.find(r => r.iso_3166_1 === 'MX') || d.content_ratings.results[0];
    if (pais) clasificacion = pais.rating || '';
}
    
    return {
        // Título en español (si está disponible)
        titulo: d.title || d.name || '',
        // Título original
        original: d.original_title || d.original_name || '',
        // Sinopsis en español
        descripcion: d.overview || '',
        // Géneros en español
        generos: (d.genres || []).map(g => normGen(g.name)),
        // Año
        anio: String(d.release_date || d.first_air_date || '').slice(0, 4),
        // Duración
        fecha: fecha,
        duracion: d.runtime ? (d.runtime + ' min') : (d.episode_run_time && d.episode_run_time[0] ? (d.episode_run_time[0] + ' min') : ''),
        // Reparto y director
        actores: cast.slice(0, 10).map(c => c.name),
        director: crew.filter(c => c.job === 'Director').map(c => c.name).slice(0, 3),
        escritores: escritores,
        // Imágenes
        portada: poster ? TMI + SIZE + poster : '',
        fondo: backdrop ? TMI + ORIG + backdrop : '',
        logo: logo ? TMI + ORIG + logo : '',
        // Puntuación de TMDB (no es IMDb, pero es válida)
        rating: d.vote_average ? { v: d.vote_average.toFixed(1), n: d.vote_count } : null,
        // Tipo
        tipo: found.kind === 'tv' ? 'Serie' : 'Película',
        clasificacion: agruparClasificacion(clasificacion),
    };
}

// Aplica los datos al artículo (solo si el campo está vacío)
const apply = (i, d) => {
    if (!d) return;
    for (const k in d) {
        if (!empty(d[k]) && (k === 'rating' || empty(i[k]))) {
            i[k] = d[k];
        }
    }
};

// Se aplica lo guardado en el dispositivo (7 días) y se descarga lo que falta, 6 a la vez y con tope de tiempo
async function enrichAll(L, onlySaved, done) {
    const W = L.filter(i => i && i.id && i.imdb);
    W.forEach(i => {
        const c = MT[i.imdb];
        if (vig(c)) apply(i, c.d);
    });
    if (onlySaved) return;
    if (!tmdbKey() && !tmdbToken()) return done && done();
    
    const q = W.filter(i => !vig(MT[i.imdb]));
    const t0 = Date.now();
    const pool = async () => {
        while (q.length && Date.now() - t0 < 12000) {
            const i = q.shift();
            try {
                const d = await tmdbDetail(i.imdb);
                if (d) {
                    MT[i.imdb] = { t: Date.now(), d };
                    apply(i, d);
                } else if (MT[i.imdb]) {
                    apply(i, MT[i.imdb].d);
                }
            } catch {
                if (MT[i.imdb]) apply(i, MT[i.imdb].d);
            }
        }
    };
    await Promise.all([pool(), pool(), pool(), pool(), pool(), pool()]);
    for (const k in MT) if (!W.some(i => i.imdb === k)) delete MT[k];
    S('stv:meta', MT);
    done && done();
}

// Esqueleto mientras llega el catálogo (después, cada portada tiene su propio esqueleto hasta cargar)
const SK='<div id="hero" class="sk"></div>'+[0,1].map(()=>'<section class="rw"><div class="sk" style="height:18px;width:140px;margin:0 0 12px var(--lp);border-radius:6px"></div><div class="ro">'+'<div class="cd"><div class="mc sk"></div></div>'.repeat(8)+'</div></section>').join('');
// Conexión real: se comprueba pidiendo un archivo propio sin caché (nunca solo navigator.onLine)
const net=()=>fetch('manifest.webmanifest?_='+Date.now(),{cache:'no-store'}).then(r=>r.ok,()=>false),off=()=>location.replace('offline.html');
async function boot(){
 $('#main').innerHTML=SK;
 if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{});
 if(!navigator.onLine)return off();
 try{(await(await fetch('.env',{cache:'no-store'})).text()).split(/\r?\n/).forEach(l=>{const m=l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);if(m)ENV[m[1]]=m[2].replace(/^["']|["']$/g,'')})}catch{}
 applyTV(ENV);
 if((ENV.BLOQUEAR||'').split(',').some(p=>p.trim()&&new RegExp(p.trim(),'i').test(navigator.userAgent))){document.body.innerHTML='<p class="em">Este dispositivo no tiene acceso</p>';return}
 if(ENV.CODIGO&&LS.getItem('stv:ok')!==tok())await gate();
 // El catálogo guardado solo se usa si falla la descarga y pertenece al mismo link; nunca se mezcla con otro
 const U=ENV.DATA_URL||'data/catalogo.json',get=async()=>{const r=await fetch(U,{cache:'no-store'});if(!r.ok)throw 0;return r.json()};
 let d,fresh=0;try{d=await get();fresh=1}catch{try{await new Promise(r=>setTimeout(r,700));d=await get();fresh=1}catch{const c=J('stv:cat',null);d=c&&c.u===U?c.d:[]}}
// Leer categorías especiales del JSON
ESPECIALES = Array.isArray(d) ? (d.especiales || []) : (d.especiales || []);
 bad=!fresh;if(fresh)S('stv:cat',{u:U,d});
 if(!fresh&&!await net())return off();
 // Regla: sin portada u opciones válidas el artículo no aparece; el id no se repite
 const RAW=Array.isArray(d)?d:d.items||[];
enrichAll(RAW,true); // aplica solo lo guardado (instantáneo) y lanza TMDB en segundo plano
 ITEMS=RAW.filter(i=>{if(!i||!i.id||!i.titulo||!i.portada||BY[i.id])return false;i.opciones=(i.opciones||[]).filter(o=>o&&o.url);i.generos=[].concat(i.generos||[]).filter(Boolean);// Series: "temporadas":[{nombre,episodios:[{titulo,duracion,opciones:[{nombre,url}]}]}] (o "episodios" directo = una sola temporada)
 const T=i.temporadas||(i.episodios?[{nombre:'Episodios',episodios:i.episodios}]:[]);i.temporadas=[].concat(T).map(t=>({nombre:t&&t.nombre,episodios:[].concat(t&&t.episodios||[]).map(x=>x&&{...x,opciones:[].concat(x.opciones||[]).filter(o=>o&&o.url)}).filter(x=>x&&x.opciones.length)})).filter(t=>t.episodios.length);if(!i.opciones.length&&!i.temporadas.length)return false;BY[i.id]=i;return true});
 // "Nuevo": la primera visita no marca nada; después, lo agregado al catálogo queda nuevo hasta que se abre
 // Con el catálogo recién descargado, se limpian de este dispositivo los artículos que ya no existen
 if(ITEMS.length&&fresh){FAV=FAV.filter(id=>BY[id]);REC=REC.filter(id=>BY[id]);S('stv:fav',FAV);S('stv:rec',REC);for(const m of[PR,DC,TS,LAST,OPT])for(const k in m)if(!BY[k.split(':')[0]])delete m[k];S('stv:pr',PR);S('stv:dc',DC);S('stv:last',LAST);S('stv:opt',OPT)}
 if(ITEMS.length){let SEEN=J('stv:seen',null);if(!SEEN)SEEN=ITEMS.map(i=>i.id);else ITEMS.forEach(i=>{if(!SEEN.includes(i.id)){SEEN.push(i.id);NEW.push(i.id);TS[i.id]=Date.now()}});NEW=NEW.filter(id=>BY[id]);S('stv:seen',SEEN);S('stv:new',NEW)}
 // Orden en catálogos, categorías, filas y búsqueda: por año, del actual hacia atrás (sin año al final); a igual año, lo más nuevo en el catálogo primero
 // (campo "fecha" del artículo, o el momento en que apareció; si empatan, el último del JSON). Lo más reciente primero (campo "fecha" del artículo, o el momento en que apareció; si empatan, el último del JSON)
ITEMS.forEach((i,k)=>i._k=k);
const ord=i=>Date.parse(i.fecha)||TS[i.id]||0;
const yr=i=>parseInt(String(i.anio))||0;
const esNuevo=i=>NEW.includes(i.id)?1:0;
ITEMS.sort((a,b)=>{
    // 1. Primero los "Nuevo"
    const nA=esNuevo(a), nB=esNuevo(b);
    if(nA!==nB) return nB-nA;
    // 2. Luego por fecha exacta (más reciente primero)
    const fA=Date.parse(a.fecha)||0, fB=Date.parse(b.fecha)||0;
    if(fA!==fB) return fB-fA;
    // 3. Luego por año descendente
    const yDiff=yr(b)-yr(a);
    if(yDiff!==0) return yDiff;
    // 4. Luego por fecha de aparición / índice
    return ord(b)-ord(a)||b._k-a._k;
});
S('stv:ts',TS);
// Mostramos el esqueleto de carga
$('#main').innerHTML=SK; 

// Esperamos a que TMDB termine de traer los datos
enrichAll(RAW, false, () => {
    // Cuando termine, dibujamos las pestañas y el Home
    chips();
    render();
    if(TV) fcs($('.sl .bt')||$('#main .cd')||$('.chip'));
});
}
const g0=i=>i.generos[0]||i.tipo||'Otros';
const nv=i=>NEW.includes(i.id)?'<span class="nv">Nuevo</span>':'';

// Convierte el tipo a plural para mostrar en el título del catálogo
const plural = (t) => {
    if (!t) return '';
    const s = String(t).trim();
    if (/s$/i.test(s)) return s;
    if (/[aeiou]$/i.test(s)) return s + 's';
    return s + 'es';
};

// Duración: si viene en minutos ("150 min" o "150") se pasa a "2h 30m"; cualquier otro texto se respeta
const dur=s=>{const t=String(s??'').trim(),m=t.match(/^(\d+)\s*(?:min(?:utos)?|m)?$/i);if(!m)return t;const n=+m[1],h=Math.floor(n/60),r=n%60;return h?(r?`${h}h ${r}m`:`${h}h`):`${r}m`};
// Normaliza los géneros que TMDB devuelve con variantes regionales
const GEN_NORM = {
    'suspense': 'Suspenso',
    'suspenso': 'Suspenso',
    'ciencia ficción': 'Ciencia ficción',
    'ciencia ficcion': 'Ciencia ficción',
    'sci-fi': 'Ciencia ficción',
    'acción': 'Acción',
    'accion': 'Acción',
    'animación': 'Animación',
    'animacion': 'Animación',
    'comedia': 'Comedia',
    'crimen': 'Crimen',
    'documental': 'Documental',
    'drama': 'Drama',
    'familia': 'Familiar',
    'familiar': 'Familiar',
    'fantasía': 'Fantasía',
    'fantasia': 'Fantasía',
    'historia': 'Historia',
    'terror': 'Terror',
    'música': 'Música',
    'musica': 'Música',
    'misterio': 'Misterio',
    'romance': 'Romance',
    'bélica': 'Bélica',
    'belica': 'Bélica',
    'western': 'Western',
    'aventura': 'Aventura',
    'guerra': 'Bélica',
    'war': 'Bélica',
    'family': 'Familiar',
    'kids': 'Familiar',
    'tv movie': 'Película de TV',
    'película de televisión': 'Película de TV'
};
const normGen = (g) => {
    if (!g) return '';
    const k = String(g).trim().toLowerCase();
    return GEN_NORM[k] || g;
};


// Formatea una fecha "YYYY-MM-DD" a "10 mayo 2024"
const formatFecha = (f) => {
    if (!f) return '';
    const partes = String(f).split('-');
    if (partes.length !== 3) return f;
    const meses = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
    const dia = parseInt(partes[2], 10);
    const mes = meses[parseInt(partes[1], 10) - 1] || '';
    const anio = partes[0];
    return `${dia} ${mes} ${anio}`;
};
const meta=i=>`${nv(i)}<span class="bd" style="--k:${icol(i)}">${esc(i.tipo||'Título')}</span>${i.clasificacion?`<span class="rt">${esc(i.clasificacion)}</span>`:''}${i.anio?`<span>${esc(i.anio)}</span>`:''}${i.duracion?`<span>${esc(dur(i.duracion))}</span>`:''}${i.temporadas.length?`<span>${i.temporadas.length} temporada${i.temporadas.length>1?'s':''}</span>`:''}`;
const slug=s=>String(s).replace(/[^\w-]/g,'-');
const titulo=i=>i.logo?`<img class="lg${i.extra?` extra lg-${slug(i.id)}`:''}" src="${esc(i.logo)}" alt="${esc(i.titulo)}">`:`<h2 class="tt">${esc(i.titulo)}</h2>`;
function fix(r){$$('img.lg',r).forEach(m=>m.onerror=()=>{const h=document.createElement('h2');h.className='tt';h.textContent=m.alt;m.replaceWith(h)});$$('.cd img',r).forEach(m=>{m.onerror=()=>m.closest('.cd').remove();const ok=()=>m.classList.add('ok');m.complete&&m.naturalWidth?ok():m.onload=ok})}
function dom(it){return new Promise(res=>{if(isCol(it.fondo))return res(it.fondo);if(DC[it.id])return res(DC[it.id]);const f=()=>res(`hsl(0 0% ${14+hue(it.id)%10}%)`);const im=new Image();im.crossOrigin='anonymous';im.onerror=f;im.onload=()=>{try{const x=document.createElement('canvas').getContext('2d');x.canvas.width=x.canvas.height=24;x.drawImage(im,0,0,24,24);const d=x.getImageData(0,0,24,24).data;let r=0,g=0,b=0,n=0;for(let i=0;i<d.length;i+=4){const m=Math.max(d[i],d[i+1],d[i+2]),k=m-Math.min(d[i],d[i+1],d[i+2]);if(m<40)continue;const w=1+k/20;r+=d[i]*w;g+=d[i+1]*w;b+=d[i+2]*w;n+=w}if(!n)return f();const c=`rgb(${r/n*.65|0},${g/n*.65|0},${b/n*.65|0})`;DC[it.id]=c;S('stv:dc',DC);res(c)}catch{f()}};im.src=it.portada})}
const tint=(it,el)=>{el.style.setProperty('--c',`hsl(0 0% ${14+hue(it.id)%10}%)`);dom(it).then(c=>el.style.setProperty('--c',c))};
const ready=(u,f)=>{const m=new Image();m.onload=m.onerror=f;m.src=u;if(m.complete)f()};
const bgImg=it=>it.fondo&&!isCol(it.fondo)?it.fondo:it.portada;
const card=i=>{const p=PR[i.id];return`<button class="cd" data-id="${esc(i.id)}" style="--k:${icol(i)}"><img src="${esc(i.portada)}" loading="lazy" alt="">${nv(i)}${p?`<u style="width:${Math.min(100,p.t/p.d*100)}%"></u>`:''}<span>${esc(i.titulo)}</span></button>`};
const more=(t,n,k)=>`<button class="cd mo" data-g="${esc(k)}" style="--k:hsl(0 0% 42%)"><div class="mc"><b>+${n}</b><small>${esc(t)}</small></div><span>Ver todo</span></button>`;
const row=(t,L,m,k)=>L.length?`<section class="rw"${k?` data-r="${k}"`:''}>
    <div class="rw-top">
        <h3>${esc(t)}</h3>
        <div class="rw-nav">
            <button class="rw-btn prev" aria-label="Anterior"><span class="ms">arrow_back_ios</span></button>
            <button class="rw-btn next" aria-label="Siguiente"><span class="ms">arrow_forward_ios</span></button>
        </div>
    </div>
    <div class="ro">${L.map(card).join('')}${m?more(...m):''}</div>
</section>`:'';
function chips(){const T=[...new Map(ITEMS.map(i=>[norm(i.tipo),i.tipo])).entries()].sort((a,b)=>rank(a[1])-rank(b[1]));
 const B=[['','Todo','home'],...T.map(([k,v])=>[k,v,ticon(v)]),['__fav','Mi lista','bookmark']];
 $('#chips').innerHTML=ITEMS.length?B.map(([k,v,ic])=>`<button class="ib chip${k===TIPO?' on':''}" data-t="${esc(k)}" title="${esc(v)}" aria-label="${esc(v)}"><span class="ms">${ic}</span></button>`).join(''):'';
$$('.chip').forEach(c=>c.onclick=()=>{
    if(c.dataset.t===TIPO)return;
    TIPO=c.dataset.t;closeS();chips();render();scrollTo(0,0);fcs($('.chip.on'))
})}
// Búsqueda: el texto de cada artículo (título, original, tipo, año, géneros en español, director, actores y guion) se normaliza una sola vez
const sx=i=>i._s||(i._s=norm([i.titulo,i.original,i.tipo,i.anio,...i.generos,...[].concat(i.director||[]),...[].concat(i.actores||[]),...[].concat(i.escritores||[])].filter(Boolean).join(' ')));
// Enlaza las portadas y las filas (se usa al dibujar la página y al actualizar solo algunas filas)
function bind(r){
    $$('.cd',r).forEach(c=>c.onclick=()=>c.dataset.g?all(c.dataset.g):open(c.dataset.id,c));
    fix(r);
    
    $$('.ro',r).forEach(ro=>{
        ro.addEventListener('scroll',()=>{cancelAnimationFrame(ro._r);ro._r=requestAnimationFrame(()=>dim(ro))},{passive:true});
        dim(ro);
        
        const section = ro.closest('.rw');
        if(!section) return;
        
        const btnPrev = section.querySelector('.prev');
        const btnNext = section.querySelector('.next');
        
        if(btnPrev && btnNext) {
    const cards = () => [...ro.querySelectorAll('.cd')];
    const key = section.dataset.r || section.querySelector('h3')?.textContent || 'row';
    let currentIdx = Number.isInteger(FIDX[key]) ? Math.min(FIDX[key], cards().length - 1) : 0;

    const updateUI = (scroll) => {
        const list = cards();
        list.forEach(c => c.classList.remove('hover-fake'));
        if (list[currentIdx]) {
            list[currentIdx].classList.add('hover-fake');
            if (scroll) {
                const offset = list[currentIdx].offsetLeft - (ro.clientWidth / 2) + (list[currentIdx].offsetWidth / 2);
                ro.scrollTo({ left: Math.max(0, offset), behavior: 'smooth' });
            }
        }
        btnPrev.disabled = currentIdx === 0;
        btnNext.disabled = currentIdx === list.length - 1;
        FIDX[key] = currentIdx;
        S('stv:fidx', FIDX);
    };

    btnPrev.onclick = (e) => { e.stopPropagation(); if (currentIdx > 0) { currentIdx--; updateUI(true); } };
    btnNext.onclick = (e) => { e.stopPropagation(); if (currentIdx < cards().length - 1) { currentIdx++; updateUI(true); } };
    
    updateUI(true);

    // Al pulsar una tarjeta, guardar el índice para que al volver se recuerde
    cards().forEach((c, idx) => c.addEventListener('click', () => { FIDX[key] = idx; S('stv:fidx', FIDX); }));

    ro.addEventListener('wheel', () => cards().forEach(c => c.classList.remove('hover-fake')), { passive: true });
    ro.addEventListener('mouseleave', () => cards().forEach(c => c.classList.remove('hover-fake')));
}
  
  });
}
// Al volver del reproductor solo se actualizan "Continuar viendo" y "Vistos recientemente"; el resto de la página no se vuelve a dibujar (así las portadas no parpadean)
function softRows(){const main=$('#main');if(TIPO||main.hidden||!main.querySelector('.rw,#hero'))return;
 let an=$('#hero');
 [['cont','Continuar viendo',ITEMS.filter(i=>PR[i.id]).slice(0,LIM)],['rec','Vistos recientemente',REC.map(id=>BY[id]).filter(Boolean).slice(0,LIM)]].forEach(([k,t,L])=>{
  const old=main.querySelector(`[data-r="${k}"]`);
  if(!L.length){if(old)old.remove();return}
  if(old&&[...old.querySelectorAll('.cd')].map(c=>c.dataset.id).join()===L.map(i=>i.id).join()){
   $$('.cd',old).forEach(c=>{const p=PR[c.dataset.id];let u=c.querySelector('u');if(p){if(!u){u=document.createElement('u');c.querySelector('img').after(u)}u.style.width=Math.min(100,p.t/p.d*100)+'%'}else if(u)u.remove()});an=old;return}
  const w=document.createElement('div');w.innerHTML=row(t,L,null,k);const n=w.firstElementChild;
  if(old)old.replaceWith(n);else if(an)an.after(n);else main.prepend(n);
  bind(n);an=n})}
function render(){
 const main=$('#main'),res=$('#res'),q=norm($('#q').value);
 const fav=TIPO==='__fav',B=fav?FAV.slice().reverse().map(id=>BY[id]).filter(Boolean):ITEMS.filter(i=>!TIPO||norm(i.tipo)===TIPO);
 const L=B.filter(i=>!q||sx(i).includes(q));
 // Búsqueda: resultados aparte; la página de fondo no se toca ni se recarga
 if(q){res.innerHTML=L.length?`<div class="gr">${L.map(card).join('')}</div>`:'<p class="em">Sin resultados</p>';res.hidden=false;main.hidden=true;$$('.sl').forEach(s=>s._v?.pause());$$('.cd',res).forEach(c=>c.onclick=()=>open(c.dataset.id,c));fix(res);return}
 clearInterval(tm);res.hidden=true;res.innerHTML='';main.hidden=false;
 if(!L.length||TIPO){main.className='sr';main.innerHTML=L.length?`${!q?`<h3 class="gh">${fav?'Mi lista':esc(plural(L[0].tipo))}</h3>`:''}<div class="gr">${L.map(card).join('')}</div>`:`<p class="em">${fav&&!q?'Tu lista aún está vacía':ITEMS.length?'Sin resultados.':bad?'No se pudo cargar el catálogo':'Aún no hay contenido agregado en data'}</p>`}
 else{
  main.className='';
  // Función exclusiva para el carrusel: une géneros con comas y "y"
  const unirGenerosHero = (arr) => {
    if (!arr || arr.length === 0) return '';
    if (arr.length === 1) return arr[0];
    return arr.slice(0, -1).join(', ') + ' y ' + arr[arr.length - 1];
};
  // Solo los artículos con "destacado": true van en el carrusel de arriba; si no hay ninguno, no hay carrusel
  const H=L.filter(i=>i.destacado).slice(0,HERO);main.className=H.length?'':'sr';
  let h=!H.length?'':`<div id="hero"><div id="trk">${H.map(i=>`<div class="sl" data-id="${esc(i.id)}">${i.fondo&&!isCol(i.fondo)?'':`<img class="pp" src="${esc(i.portada)}" alt="">`}<div class="in">${titulo(i)}<p class="mt">${meta(i)}<span class="hero-gen">${esc(unirGenerosHero(i.generos))}</span></p>${i.descripcion ? `<p class="hero-ds">${esc(i.descripcion)}</p>` : ''}<button class="bt" tabindex="0"><span class="ms">info</span>Ver detalles</button></div></div>`).join('')}</div>${H.length>1?'<button class="ib hn pv" aria-label="Anterior"><span class="ms">chevron_left</span></button><button class="ib hn nx" aria-label="Siguiente"><span class="ms">chevron_right</span></button>':''}<div id="dots">${H.map(()=>'<i></i>').join('')}</div></div>`;
  h+=row('Continuar viendo',L.filter(i=>PR[i.id]).slice(0,LIM),null,'cont');h+=row('Vistos recientemente',REC.map(id=>BY[id]).filter(Boolean).slice(0,LIM),null,'rec');
  const G=new Map();L.forEach(i=>{const k=norm(g0(i));if(!G.has(k))G.set(k,[g0(i),[]]);G.get(k)[1].push(i)});

// ===== Categorías especiales =====
// Ordenamos las especiales por posición
  // ===== Construimos las filas de género =====
  const filasGenero = [];
  G.forEach(([t,l],k)=>{
    filasGenero.push(row(TIT[k]||t,l.slice(0,LIM),l.length>LIM?[t,l.length-LIM,k]:null));
  });

  // ===== Categorías especiales =====
  const buildEsp = (esp) => {
    const Lst = L.filter(i => i.id && i.id.startsWith(esp.id + '-'));
    if (!Lst.length) return '';
    const fondoStyle = esp.fondo
      ? `--fondo:${isCol(esp.fondo) ? esp.fondo : `url('${esp.fondo}')`}`
      : '';
    const fila = row(esp.titulo, Lst, null, null);
    if (!fila) return '';
    return fila.replace(/^<section class="rw"/, `<section class="rw rw-esp" style="${fondoStyle}"`);
};

  const ESP_ORD = [...ESPECIALES].sort((a,b) => (a.posicion||0) - (b.posicion||0));

  const filasFinal = [];

  // 1. Especiales con posición 0
  ESP_ORD.filter(e => (e.posicion||0) === 0).forEach(e => {
    const html = buildEsp(e);
    if (html) filasFinal.push(html);
  });

  // 2. Filas de género, insertando especiales en su posición
  filasGenero.forEach((htmlGen, idx) => {
    filasFinal.push(htmlGen);
    ESP_ORD.filter(e => (e.posicion||0) === idx + 1).forEach(e => {
      const html = buildEsp(e);
      if (html) filasFinal.push(html);
    });
  });

  // 3. Especiales con posición mayor que el número de filas de género
  ESP_ORD.filter(e => (e.posicion||0) > filasGenero.length).forEach(e => {
    const html = buildEsp(e);
    if (html) filasFinal.push(html);
  });

  h += filasFinal.join('');
  main.innerHTML=h;
  
  
  $$('.sl').forEach(s=>{const i=BY[s.dataset.id];tint(i,s);if(!(i.fondo&&!isCol(i.fondo)))s.style.setProperty('--bi','none');else s.style.setProperty('--bi',`url("${i.fondo}")`);ready(i.fondo&&!isCol(i.fondo)?i.fondo:i.portada,()=>s.classList.add('rd'));s.querySelector('.bt').onclick=()=>open(i.id,s);fix(s)});
  if(H.length){const t=$('#trk'),n=H.length,D=$$('#dots i');const act=k=>{D.forEach((d,j)=>d.classList.toggle('on',j===k));$$('.hn').forEach(b=>b.classList.toggle('off',b.classList.contains('nx')?k===n-1:k===0));$$('.sl').forEach((s,j)=>{const v=s._v;if(j===k){s.dataset.a=1;if(v)v._on?v.play().catch(()=>{}):v._go();else prev(BY[s.dataset.id],s)}else{s.dataset.a=0;v?.pause()}})};
  let ak=0;act(0);t.onscroll=()=>{const k=Math.round(t.scrollLeft/t.clientWidth);if(k!==ak){ak=k;act(k)}};
  let dr=1;const auto=()=>{clearInterval(tm);if(n>1)tm=setInterval(()=>{if(document.hidden||$('#main').hidden||!$('#det').hidden||!$('#ply').hidden)return;const k=Math.round(t.scrollLeft/t.clientWidth);if(k>=n-1)dr=-1;else if(k<=0)dr=1;t.scrollTo({left:(k+dr)*t.clientWidth,behavior:'smooth'})},6000)};
  t.onpointerdown=()=>{clearInterval(tm);clearTimeout(rs);rs=setTimeout(auto,9000)};auto();
  $$('.hn').forEach(b=>b.onclick=()=>{if(b.classList.contains('off'))return;const k=Math.round(t.scrollLeft/t.clientWidth),d=b.classList.contains('nx')?1:-1;t.scrollTo({left:(k+d)*t.clientWidth,behavior:'smooth'});t.onpointerdown()})}
 }
 bind(main);
}

function refreshMeta(){
 // Detalle abierto: actualiza solo los textos que dependen de TMDB
 if(cur&&!$('#det').hidden){
  const i=cur;
  const ot=$('#det .ot'),aw=$('#det .aw'),crs=$('#det .crs');
  // Título original (solo si es distinto del tuyo)
  const oTxt=i.original&&norm(i.original)!==norm(i.titulo)?esc(i.original):'';
  if(oTxt){if(ot)ot.textContent=i.original;else{const p=document.createElement('p');p.className='ot';p.textContent=i.original;$('#det .dA .tt,#det .dA .lg')?.after(p)}}
  else if(ot)ot.remove();
  // Premios (si el JSON tiene premios manuales, se muestran)
  if(!empty(i.premios)){if(aw)aw.lastChild.textContent=i.premios;else{const p=document.createElement('p');p.className='aw';p.innerHTML='<span class="ms">emoji_events</span>'+esc(i.premios);$('#det .dA .ot,#det .dA .tt,#det .dA .lg')?.after(p)}}
  else if(aw)aw.remove();
  // Dirección, Guion, Reparto
  if(crs){
   const rows=[['Dirección',i.director],['Guion',i.escritores],['Reparto',i.actores]].filter(r=>!empty(r[1]));
   if(rows.length)crs.innerHTML=rows.map(r=>`<p class="cr"><b>${r[0]}</b>${esc([].concat(r[1]).join(', '))}</p>`).join('');
  }
 }
 // Carrusel: actualiza el bloque de metadatos del slide activo (por si TMDB añadió año, duración, etc.)
 $$('.sl').forEach(s=>{const i=BY[s.dataset.id];if(!i)return;const mt=s.querySelector('.mt');if(mt)mt.innerHTML=meta(i)});
}
// Fila tipo slide: cada artículo que se desplaza bajo la barra pierde opacidad poco a poco
function dim(ro){const st=ro.getBoundingClientRect().left+parseFloat(getComputedStyle(ro).paddingLeft);$$('.cd',ro).forEach(c=>{const r=c.getBoundingClientRect(),o=Math.max(.3,1-Math.max(0,st-r.left-1)/r.width*.7);c.style.opacity=o<1?o:''})}
// Con control remoto/teclado, el artículo seleccionado se alinea al inicio de la fila (uno por uno)
addEventListener('focusin',e=>{const c=e.target.closest?.('.ro .cd');if(TV&&c&&c.matches(':focus-visible'))c.scrollIntoView({inline:'start',block:'nearest',behavior:'smooth'})});
const hist=n=>history.pushState({n},'');
const ah=t=>`<div class="ah"><button class="ib" id="ax" aria-label="Regresar"><span class="ms">arrow_back</span></button><h2>${esc(t)}</h2></div>`;
// AQUÍ EDITA: texto de la sección de apoyo (tu usuario de Buy Me a Coffee va en BMC_USER del .env)
const DON='Este proyecto fue creado por pura afición y sin fines de lucro. No se pide nada a cambio, pero si te nace apoyar este espacio para que siga creciendo, se acepta con gusto un café.\n¡Gracias por estar aquí!';
let BM=0,SKIP=0;
const bmcOn=()=>{const f=$('#bmc-iframe');if(!f)return false;const s=getComputedStyle(f);return s.display!=='none'&&s.visibility!=='hidden'&&f.getBoundingClientRect().width>0};
let BML;
// El script del visor se carga al entrar a la sección (antes de pulsar el botón) para que abra rápido
const bmcLoad=()=>BML||(BML=new Promise(res=>{const s=document.createElement('script');s.src='https://cdnjs.buymeacoffee.com/1.0.0/widget.prod.min.js';
 Object.entries({name:'BMC-Widget',cfasync:'false',id:ENV.BMC_USER,description:'Apoya a STV',message:'',color:'#ffa21a',position:'Right',x_margin:'18',y_margin:'18'}).forEach(([k,v])=>s.setAttribute('data-'+k,v));
 s.onload=()=>{dispatchEvent(new Event('DOMContentLoaded'));let n=0;const t=setInterval(()=>{if($('#bmc-wbtn')||++n>50){clearInterval(t);res(!!$('#bmc-wbtn'))}},100)};s.onerror=()=>res(false);document.head.append(s)}));
function donar(){
    const p=$('#all'),u=ENV.BMC_USER,f=ENV.BMC_FOTO;
    // Leemos la variable: si es "si", "no" o "ambas"
    const modo = String(ENV.SOLO_QR || 'no').toLowerCase();
    const qq = ENV.QR_URL || 'icons/qr.png';
    
    const mostrarQR = modo === 'si' || modo === 'ambas';
    const mostrarBMC = modo === 'no' || modo === 'ambas';
    
    clearTimeout(p._t);p.classList.remove('out');
    
    // 1. Preparamos la foto del perfil (si existe) o el ícono de café
    const ph = '<span class="av ph"><span class="ms">coffee</span></span>';
    const foto = f ? `<img class="av" id="pfo" src="${esc(f)}" alt="">` : ph;
    
    let contenido = `<div class="dn">`;
    
    // SIEMPRE mostramos el contenedor de la foto/logo
    contenido += `<div class="pf">${foto}<img class="bdg" src="icons/logo.png" alt="STV"></div>`;
    
    // --- BLOQUE DE BUY ME A COFFEE (Si está activo) ---
    if (mostrarBMC) {
        contenido += `<h3>${u?'@'+esc(u):'Buy Me a Coffee'}</h3>`;
        contenido += `<p>${esc(DON)}</p>`;
        // Mostramos el botón solo si hay usuario configurado
        contenido += u ? `<button class="bt" id="bmc"><span class="ms">coffee</span><b>Invítame un café</b></button><small>El monto lo eliges tú al donar. El pago se procesa en Buy Me a Coffee.</small>` : `<p>Aún no hay un usuario configurado (BMC_USER en el .env).</p>`;
    } else {
        // Si es solo QR, mostramos el texto normal
        contenido += `<h3>Donar a SalemTV</h3>`;
        contenido += `<p>${esc(DON)}</p>`;
    }

    // --- BLOQUE DEL QR (Si está activo) ---
    if (mostrarQR) {
        contenido += `<div class="qr" style="display:grid"><p>Escanea el código con tu billetera digital</p><img src="${esc(qq)}" alt="Código QR para donar"></div>`;
    }

    // Cerramos el contenedor principal
    contenido += `</div>`;

    p.innerHTML=`${ah('Apoya el proyecto')}${contenido}`;
    p.hidden=false;p.scrollTop=0;hist('a');document.body.style.overflow='hidden';
    $('#ax').onclick=()=>history.back();
    
    // Manejo de errores de la imagen y del botón
    const im=$('#pfo');
    if(im) im.onerror=()=>{ im.outerHTML = ph; };
    
    if (mostrarBMC && u) {
        $('#bmc').onclick=bmc;
        bmcLoad();
        fcs($('#bmc')||$('#ax'));
    } else {
        fcs($('#ax'));
    }
}
    
// Abre el visor oficial de Buy Me a Coffee dentro de la app; el botón muestra "Abriendo…" hasta que el visor aparece
async function bmc(){const b=$('#bmc'),u=ENV.BMC_USER,url='https://www.buymeacoffee.com/'+encodeURIComponent(u),out=()=>window.open(url,'_blank','noopener'),h=b.innerHTML;
 const rst=()=>{if(b.isConnected){b.classList.remove('ld');b.innerHTML=h}};
 b.classList.add('ld');b.innerHTML='<span class="ms">progress_activity</span><b>Abriendo…</b>';
 await bmcLoad();const w=$('#bmc-wbtn');if(!w){BML=0;rst();return out()}
 w.click();let n=0;const t=setInterval(()=>{if(bmcOn()){clearInterval(t);rst();BM=1;hist('b');$('#bmc-iframe').focus()}else if(++n>60){clearInterval(t);rst();out()}},100)}
document.addEventListener('click',e=>{if(BM&&e.target.closest?.('#bmc-close-btn')){BM=0;SKIP=1;history.back()}},true);
// AQUÍ EDITA: textos de "Acerca de" (quiénes somos, contenido, derechos de autor, privacidad); el correo de contacto va en CONTACTO del .env
const ACERCA=[
 ['Quiénes somos','STV es un proyecto educativo y sin fines de lucro, hecho por un aficionado como trabajo de clase. No es una empresa ni una plataforma comercial.'],
 ['Sobre el contenido','STV no aloja, almacena ni distribuye videos. Solo organiza y muestra enlaces a contenido que ya está disponible públicamente y de forma gratuita en Internet. No se cobra por ver ningún contenido.'],
 ['Derechos de autor','Los nombres, portadas, logos y marcas pertenecen a sus respectivos dueños y se muestran solo con fines informativos. Si eres titular de derechos y quieres que retiremos un enlace o una imagen, escríbenos y lo revisaremos.'],
 ['Apoyo voluntario','El apoyo mediante billetera digital es totalmente voluntario y no da acceso a contenido adicional.'],
 ['Privacidad','STV no almacena cuentas de usuario. Tu lista, tu progreso y tus preferencias se guardan solo en tu dispositivo. Los servicios externos (videos, e imágenes) tienen sus propias políticas.']];
function acerca(){const p=$('#all'),c=ENV.CONTACTO;clearTimeout(p._t);p.classList.remove('out');
 p.innerHTML=`${ah('Acerca de')}<div class="ab"><div class="abh"><img src="icons/logo.png" alt=""><b>SalemTV</b></div>${ACERCA.map(([t,x])=>`<section><h3>${esc(t)}</h3><p>${esc(x)}</p></section>`).join('')}${c?`<section><h3>Contacto</h3><p>${/@/.test(c)?`<a href="mailto:${esc(c)}">${esc(c)}</a>`:esc(c)}</p></section>`:''}</div>`;
 p.hidden=false;p.scrollTop=0;hist('a');document.body.style.overflow='hidden';$('#ax').onclick=()=>history.back();fcs($('#ax'))}
$('#ab').onclick=acerca;
$('#logo').onclick = () => {
    recargarSoloContenido();
};
$('#dn').onclick=donar;
// Navegador propio: los links externos de la app se abren en un panel dentro del proyecto (con flecha para cerrar y botón para abrir en el navegador del aparato)
function web(url,t){const p=$('#web');clearTimeout(p._t);p.classList.remove('out');
 p.innerHTML=`<div class="ah"><button class="ib" id="wx" aria-label="Regresar"><span class="ms">arrow_back</span></button><h2>${esc(t||new URL(url).hostname.replace(/^www\./,''))}</h2><button class="ib" id="wo" aria-label="Abrir en el navegador"><span class="ms">open_in_new</span></button></div><iframe id="wf" class="sk" referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-forms" allow="fullscreen"></iframe>`;
 const f=$('#wf');f.onload=()=>f.classList.remove('sk');f.src=url;
 p.hidden=false;hist('w');$('#wx').onclick=()=>history.back();$('#wo').onclick=()=>window.open(url,'_blank','noopener');fcs($('#wx'))}
const closeW=()=>{const p=$('#web');p.classList.add('out');clearTimeout(p._t);p._t=setTimeout(()=>{p.hidden=true;p.innerHTML='';p.classList.remove('out')},230)};
document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!a)return;const u=new URL(a.href,location.href);if(/^https?:$/.test(u.protocol)&&u.origin!==location.origin){e.preventDefault();web(u.href)}});
// Panel "ver todo": título arriba y todos los artículos de esa clasificación (más nuevos primero)
function all(k){const L=ITEMS.filter(i=>norm(g0(i))===k),p=$('#all');if(!L.length)return;clearTimeout(p._t);p.classList.remove('out');
 p.innerHTML=`${ah(g0(L[0]))}<div class="gr">${L.map(card).join('')}</div>`;
 p.hidden=false;p.scrollTop=0;document.body.style.overflow='hidden';hist('a');$('#ax').onclick=()=>history.back();$$('.cd',p).forEach(c=>c.onclick=()=>open(c.dataset.id,c));fix(p);fcs($('#ax'))}
const closeA=()=>{const p=$('#all');p.classList.add('out');clearTimeout(p._t);p._t=setTimeout(()=>{p.hidden=true;p.innerHTML='';p.classList.remove('out')},230);document.body.style.overflow='';};
function open(id,from){
 if(NEW.includes(id)){NEW=NEW.filter(x=>x!==id);S('stv:new',NEW);$$(`[data-id="${CSS.escape(id)}"] .nv`).forEach(x=>x.remove())}
 {const r=OPT[id],n=BY[id].opciones.length;sel=n>1?(r>=0&&r<n?r:-1):0}cur=BY[id];const d=$('#det'),i=cur,sr=i.temporadas.length>0;
 clearTimeout(d._t);d.classList.remove('out');
 d.innerHTML=`<div class="bg"></div><button class="ib x" id="dx" aria-label="Cerrar"><span class="ms">close</span></button><div class="sh"><div class="bd2"><div class="dA">${titulo(i)}${i.original&&norm(i.original)!==norm(i.titulo)?`<p class="ot">${esc(i.original)}</p>`:''}${String(ENV.PREMIOS||'si').toLowerCase()!=='no'&&!empty(i.premios)?`<p class="aw"><span class="ms">emoji_events</span>${esc(i.premios)}</p>`:''}<p class="mt">${meta(i)}</p><div class="gn">${i.generos.map(g=>`<span>${esc(g)}</span>`).join('')}</div><div id="rt"></div>${i.descripcion?`<p class="ds">${esc(i.descripcion)}</p>`:''}</div><div class="dB"><div class="pr"><button id="go"></button><button id="chg" aria-label="Cambiar opción"><span class="ms">expand_more</span></button></div><div class="ol" id="ol">${i.opciones.map((o,k)=>`<button data-i="${k}"><span class="ms">play_circle</span>${esc(o.nombre||'Opción '+(k+1))}</button>`).join('')}</div>${sr?'<div class="ss" id="ss">'+i.temporadas.map((t,k)=>`<button class="tb" data-s="${k}">${esc(t.nombre||'Temporada '+(k+1))}</button>`).join('')+'</div><div class="eps" id="eps"></div>':''}<button class="fv" id="fv"></button>
<div class="crs">${[['Dirección',i.director],['Guion',i.escritores],['Reparto',i.actores],['Estreno',formatFecha(i.fecha)]].filter(r=>!empty(r[1])).map(r=>`<p class="cr"><b>${r[0]}</b>${esc([].concat(r[1]).join(', '))}</p>`).join('')}</div></div></div></div>`;
 const bg=d.querySelector('.bg');bg.style.setProperty('--bi',`url("${bgImg(i)}")`);tint(i,bg);prev(i,bg);fix(d);ready(bgImg(i),()=>bg.classList.add('rd'))
 window.stvScrollY = window.scrollY;$$('.sl').forEach(s=>s._v?.pause());d.hidden=false;d.scrollTop=0;document.body.style.overflow='hidden';hist('d');
 const opt=()=>{const o=i.opciones,m=o.length>1;$('#go').innerHTML=sel<0?'<span class="ms">format_list_bulleted</span><b>Elegir opción</b>':`<span class="ms ms-filled">play_arrow</span><b>Reproducir${m?' · '+esc(o[sel].nombre||'Opción '+(sel+1)):''}</b>`;$('#chg').hidden=!m||sel<0;$$('#ol button').forEach((b,k)=>b.classList.toggle('sel',k===sel));$('#ol').classList.remove('on');$('#chg').classList.remove('on')};
 const tog=()=>{$('#ol').classList.toggle('on');$('#chg').classList.toggle('on')};
 const fv=()=>{const on=FAV.includes(i.id);$('#fv').classList.toggle('on',on);$('#fv').innerHTML=on?'<span class="ms">bookmark_remove</span>Quitar de mi lista':'<span class="ms">bookmark_add</span>Agregar a mi lista'};
 opt();fv();
 $('#go').onclick=()=>sel<0?tog():play(i,sel);$('#chg').onclick=tog;
 $$('#ol button').forEach(b=>b.onclick=()=>{sel=+b.dataset.i;OPT[i.id]=sel;S('stv:opt',OPT);opt();fcs($('#go'))});
 if(sr){// temporadas y episodios; la opción elegida de cada episodio se recuerda
  const Sx=$('#ss'),E=$('#eps'),K=(s,e)=>`${i.id}:${s}:${e}`;let ts=(LAST[i.id]||[0])[0];if(!i.temporadas[ts])ts=0;
  const tg=()=>{const l=LAST[i.id];return l&&i.temporadas[l[0]]&&i.temporadas[l[0]].episodios[l[1]]?l:[0,0]};
  const ro=(s,e,o)=>{const r=OPT[K(s,e)];return o.length>1?(r>=0&&r<o.length?r:-1):0};
  const lbl=()=>{const[s,e]=tg(),o=i.temporadas[s].episodios[e].opciones,m=o.length>1,k=ro(s,e,o),n=`T${s+1} E${e+1}`;
   $('#go').innerHTML=k<0?`<span class="ms">format_list_bulleted</span><b>Elegir opción · ${n}</b>`:`<span class="ms ms-filled">play_arrow</span><b>${LAST[i.id]?'Continuar':'Reproducir'} · ${n}${m?' · '+esc(o[k].nombre||'Opción '+(k+1)):''}</b>`;
   $('#chg').hidden=!m||k<0;$('#ol').classList.remove('on');$('#chg').classList.remove('on');
   $('#ol').innerHTML=o.map((x,j)=>`<button data-j="${j}" class="${j===k?'sel':''}"><span class="ms">play_circle</span>${esc(x.nombre||'Opción '+(j+1))}</button>`).join('');
   $$('#ol button').forEach(b=>b.onclick=()=>{OPT[K(s,e)]=+b.dataset.j;S('stv:opt',OPT);lbl();fcs($('#go'))})};
  const eps=()=>{$$('.tb',Sx).forEach((b,k)=>b.classList.toggle('on',k===ts));
   E.innerHTML=i.temporadas[ts].episodios.map((x,e)=>{const p=PR[K(ts,e)],m=x.opciones.length>1;return`<div class="ep"><button class="er" data-e="${e}"><span class="en">${e+1}</span><span class="et"><b>${esc(x.titulo||'Episodio '+(e+1))}</b>${x.duracion?`<small>${esc(x.duracion)}</small>`:''}</span><span class="ms ms-filled">${m?'expand_more':'play_arrow'}</span>${p?`<u style="width:${Math.min(100,p.t/p.d*100)}%"></u>`:''}</button>${m?`<div class="ol">${x.opciones.map((o,k)=>`<button data-e="${e}" data-k="${k}" class="${k===OPT[K(ts,e)]?'sel':''}"><span class="ms">play_circle</span>${esc(o.nombre||'Opción '+(k+1))}</button>`).join('')}</div>`:''}</div>`}).join('');
   $$('.er',E).forEach(b=>b.onclick=()=>{const e=+b.dataset.e;if(i.temporadas[ts].episodios[e].opciones.length>1)b.parentElement.querySelector('.ol').classList.toggle('on');else play(epObj(i,ts,e),0)});
   $$('.ol button',E).forEach(b=>b.onclick=()=>play(epObj(i,ts,+b.dataset.e),+b.dataset.k))};
  $$('.tb',Sx).forEach((b,k)=>b.onclick=()=>{ts=k;eps()});
  $('#go').onclick=()=>{const[s,e]=tg(),k=ro(s,e,i.temporadas[s].episodios[e].opciones);k<0?tog():play(epObj(i,s,e),k)};
  lbl();eps();DREF=()=>{if($('#go')){lbl();eps()}}}else DREF=()=>{if($('#go'))opt()};
 $('#fv').onclick=()=>{FAV=FAV.includes(i.id)?FAV.filter(x=>x!==i.id):[...FAV,i.id];S('stv:fav',FAV);DIRTY=1;fv()};
 $('#dx').onclick=()=>history.back();d.onclick=e=>{if(e.target===d)history.back()};
 imdb(i).then(h=>{if(cur===i&&$('#rt'))$('#rt').innerHTML=h});fcs($('#go'));
}
// Puntuación (TMDB) — usa i.rating directamente
async function imdb(i){
    if (!i.imdb) return '';
    const u = `https://www.imdb.com/title/${encodeURIComponent(i.imdb)}/`;
    const r = i.rating && i.rating.v ? i.rating : null;
    return `<a class="im" href="${u}" target="_blank" rel="noopener">${r ? `<span class="ms ms-filled">star</span>${esc(r.v)}/10 <small>${esc(r.n)} votos</small>` : '<span class="ms">pending</span><small>Aún no se registraron votos</small>'}</a>`;
}
const closeD=()=>{DREF=null;$$('.sl[data-a="1"]').forEach(s=>s._v?._on&&s._v.play().catch(()=>{}));{const d=$('#det');d.classList.add('out');clearTimeout(d._t);d._t=setTimeout(()=>{d.hidden=true;d.innerHTML='';d.classList.remove('out')},230)}if($('#all').hidden){document.body.style.overflow='';}if (typeof window.stvScrollY !=='undefined'){window.scrollTo(0,window.stvScrollY);}if(DIRTY){DIRTY=0;if(TIPO==='__fav')render();}};
const hls=(ok,no)=>{if(window.Hls)return Hls.isSupported()?ok():no();const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js';s.onload=()=>Hls.isSupported()?ok():no();s.onerror=no;document.head.append(s)};
// Preview (tráiler) en lugar de la portada: se precarga en silencio y entra con transición cuando ya puede reproducirse sin trabarse
function prev(it,host){
 if(!it.preview||host._v)return;
 const v=host._v=document.createElement('video'),u=it.preview.trim();v.className='pvv';v.muted=v.loop=v.playsInline=true;v.preload='auto';
 v._go=()=>{if(v._on){v.play().catch(()=>{});return}if(v.readyState<3||host.dataset.a==='0')return;v._on=1;v.play().then(()=>{v.classList.add('on');host.classList.add('pvon')}).catch(()=>{v._on=0})};
 v.oncanplaythrough=v._go;v.onerror=()=>v.remove();host.prepend(v);
 if(/\.m3u8(\?|#|$)/i.test(u)&&!v.canPlayType('application/vnd.apple.mpegurl'))hls(()=>{const h=new Hls();h.loadSource(u);h.attachMedia(v)},()=>v.src=u);else v.src=u;
}
// Reproductores incrustados: protegidos (sandbox) para que no abran ventanas emergentes ni anuncios ni redirijan la app.
// Por opción se puede cambiar en el JSON: "sandbox":false (sin protección, si un reproductor no funciona) o "popups":true (permite ventanas nuevas)
const frame=(u,o)=>{const f=document.createElement('iframe');f.allow='autoplay; fullscreen; encrypted-media; picture-in-picture';f.allowFullscreen=true;f.referrerPolicy='no-referrer';
 if(!(o&&o.sandbox===false)&&ENV.SANDBOX!=='no')f.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms allow-presentation'+(o&&o.popups?' allow-popups allow-popups-to-escape-sandbox':''));
 f.src=u;$('#pv').append(f)};
function video(u,it){
 const v=document.createElement('video');v.controls=v.autoplay=v.playsInline=true;$('#pv').append(v);let last=0;
 v.setAttribute('x-webkit-airplay','allow');
 if('mediaSession'in navigator)navigator.mediaSession.metadata=new MediaMetadata({title:it.titulo,artist:'STV',album:'STV',artwork:[{src:new URL('icons/icon-512.png',location.href).href,sizes:'512x512',type:'image/png'}]});
 v.onloadedmetadata=()=>{const p=PR[it.id];if(p&&p.t>5&&p.t<v.duration-10)v.currentTime=p.t};
 v.ontimeupdate=()=>{if(Math.abs(v.currentTime-last)>5&&isFinite(v.duration)&&v.duration>60){last=v.currentTime;if(v.currentTime/v.duration>.95){delete PR[it.id];if(it._p)delete PR[it._p]}else{PR[it.id]={t:v.currentTime,d:v.duration};if(it._p)PR[it._p]={t:v.currentTime,d:v.duration}};S('stv:pr',PR)}};
 v.onerror=()=>{v.remove();frame(u)};
 if(/\.m3u8(\?|#|$)/i.test(u)&&!v.canPlayType('application/vnd.apple.mpegurl'))hls(()=>{HL=new Hls();HL.loadSource(u);HL.attachMedia(v)},()=>v.src=u);else v.src=u;
}
const kill=()=>{const v=$('#pv video');if(v){v.pause();v.removeAttribute('src');v.load()}if(HL){HL.destroy();HL=null}$$('#pv iframe').forEach(f=>f.src='about:blank');$('#pv').innerHTML=''};
// Un episodio se reproduce como un artículo propio (su progreso se guarda aparte; lo reciente y Mi lista usan el artículo de la serie)
const epObj=(i,s,e)=>({id:`${i.id}:${s}:${e}`,_p:i.id,_s:s,_e:e,titulo:`${i.titulo} · T${s+1} E${e+1}`,opciones:i.temporadas[s].episodios[e].opciones});
async function play(it,k,re){
 const o=it.opciones[k],p=$('#ply'),tk=++PT,pid=it._p||it.id;let u=o.url.trim(),m3=false;pk=k;cid=it.id;LP=it;
 kill();if(re){delete PR[it.id];S('stv:pr',PR)}else{hist('p');OPT[it.id]=k;S('stv:opt',OPT);REC=[pid,...REC.filter(x=>x!==pid)].slice(0,20);S('stv:rec',REC);if(it._p){LAST[pid]=[it._s,it._e];S('stv:last',LAST)}}
 $$('.sl').forEach(s=>s._v?.pause());$$('#det video').forEach(v=>v.pause());
 $('#ptt').textContent=it.titulo+(it.opciones.length>1&&o.nombre?' · '+o.nombre:'');p.hidden=false;document.title=`STV · ${it.titulo}`;wake();fcs($('#bk'));

 if(/\.m3u(\?|#|$)/i.test(u)){try{const l=(await(await fetch(u)).text()).split(/\r?\n/).find(x=>x.trim()&&x[0]!=='#');if(l){u=new URL(l.trim(),u).href;m3=true}}catch{}}
 if(tk!==PT)return;
 const y=u.match(/(?:youtu\.be\/|[?&]v=|embed\/|live\/|shorts\/)([\w-]{11})/);
 if(y)frame(`https://www.youtube.com/embed/${y[1]}?autoplay=1&playsinline=1&rel=0`,o);
 else if(m3||/\.(mp4|webm|ogv|m4v|mov|mkv|m3u8)(\?|#|$)/i.test(u))video(u,it);
 else frame(u,o);
}
function wake(){const p=$('#ply');p.classList.remove('h');clearTimeout(ht);ht=setTimeout(()=>p.classList.add('h'),OCULTAR_MS)}
const closeP=()=>{PT++;clearTimeout(ht);kill();document.title='STV';$('#ply').hidden=true;$$('#det video').forEach(v=>v._on&&v.play().catch(()=>{}));if($('#det').hidden||!cur)return;DREF&&DREF();softRows()};
$('#ply').addEventListener('pointerdown',wake);$('#ply').addEventListener('pointermove',wake);$('#hz').onclick=wake;
$('#bk').onclick=()=>{
    const estabaFull = !!document.fullscreenElement;
    history.back();
    if(estabaFull) {
        setTimeout(()=>{
            if(!document.fullscreenElement && document.documentElement.requestFullscreen) {
                document.documentElement.requestFullscreen().catch(()=>{});
            }
        }, 50);
    }
};
// Refrescar solo el video: lo detiene por completo y lo carga de cero
$('#rf').onclick=()=>{if(LP)play(LP,pk,true)};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ev=e;$('#ins').hidden=false});
$('#ins').onclick=async()=>{ev.prompt();await ev.userChoice;ev=null;$('#ins').hidden=true};
addEventListener('appinstalled',()=>$('#ins').hidden=true);
addEventListener('popstate',()=>{if(SKIP){SKIP=0;return}if(BM){BM=0;if(bmcOn())$('#bmc-close-btn')?.click();return}if(!$('#ply').hidden)closeP();else if(!$('#web').hidden)closeW();else if(!$('#det').hidden)closeD();else if(!$('#all').hidden)closeA()});
$('#bs').onclick=()=>{SY=scrollY;$('#sb').hidden=false;$('#q').focus()};
// Cerrar la búsqueda solo muestra de nuevo la página que ya estaba cargada (sin recargar)
let QT;
const showMain=()=>{$('#res').hidden=true;$('#res').innerHTML='';$('#main').hidden=false;$$('.sl[data-a="1"]').forEach(s=>s._v?._on&&s._v.play().catch(()=>{}))};
const closeS=()=>{clearTimeout(QT);$('#q').value='';$('#sb').hidden=true;showMain()};
$('#qx').onclick=()=>{closeS();scrollTo(0,SY)};
// Búsqueda fluida: se espera un instante a que termines de escribir y, si el campo queda vacío, solo se vuelve a mostrar la página que ya estaba cargada
$('#q').oninput=()=>{clearTimeout(QT);if(!$('#q').value.trim()){showMain();return}QT=setTimeout(render,120)};
// Control remoto / teclado: flechas para navegar, Atrás/Esc para regresar
addEventListener('keydown',e=>{
 const k=e.key,inp=e.target.tagName==='INPUT';
 if((e.ctrlKey||e.metaKey)&&['+','-','=','0'].includes(k)){e.preventDefault();return}
 if(!$('#ply').hidden){wake();const v=$('#pv video'),c=e.keyCode;if(v){if(k==='MediaPlayPause'||[179,10252].includes(c)){v.paused?v.play():v.pause();e.preventDefault();return}if(k==='MediaPlay'||c===415){v.play();return}if(k==='MediaPause'||c===19){v.pause();return}if(k==='MediaFastForward'||c===417){v.currentTime+=10;return}if(k==='MediaRewind'||c===412){v.currentTime-=10;return}}}
 if(k==='Escape'||k==='GoBack'||k==='BrowserBack'||k==='XF86Back'||[10009,461,4].includes(e.keyCode)||(k==='Backspace'&&!inp)){if(history.state?.n){history.back();e.preventDefault()}else if(!$('#sb').hidden)$('#qx').click();return}
 const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[k];if(!d||!TV||(inp&&d[0]))return;
 const root=!$('#gate').hidden?$('#gate'):!$('#ply').hidden?$('#ply'):!$('#web').hidden?$('#web'):!$('#det').hidden?$('#det'):!$('#all').hidden?$('#all'):document;
 const L=$$('button,a,input',root).filter(x=>x.offsetParent&&!x.closest('.ol:not(.on)')&&!x.closest('[hidden]')&&getComputedStyle(x).visibility!=='hidden'&&!x.closest('.sl[data-a="0"]')),c=document.activeElement;
 if(!L.includes(c)){L[0]?.focus();e.preventDefault();return}
 const a=c.getBoundingClientRect(),ax=a.left+a.width/2,ay=a.top+a.height/2;let b,bs=1e9;
 L.forEach(x=>{if(x===c)return;const r=x.getBoundingClientRect(),dx=r.left+r.width/2-ax,dy=r.top+r.height/2-ay,pr=dx*d[0]+dy*d[1];if(pr<=2)return;const s=pr+2.5*Math.abs(d[0]?dy:dx);if(s<bs){bs=s;b=x}});
 if(b){b.focus();e.preventDefault()}
});
document.addEventListener('touchstart',()=>{},{passive:true});
// Aspecto de app: sin zoom, sin menú al mantener presionado, sin copiar ni arrastrar (los campos de texto siguen normales)
const tx=e=>e.target.closest?.('input,textarea');
['gesturestart','gesturechange','gestureend'].forEach(t=>document.addEventListener(t,e=>e.preventDefault()));
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
['contextmenu','copy','cut','dragstart','selectstart'].forEach(t=>document.addEventListener(t,e=>{if(!tx(e))e.preventDefault()}));
addEventListener('wheel',e=>{if(e.ctrlKey)e.preventDefault()},{passive:false});// necesario para que :active funcione en iPhone
addEventListener('offline',off);

// Pantalla completa para todo el proyecto (desactivado en TV)
if (!TV) {
    const goFull = () => {
        const el = document.documentElement;
        if (!document.fullscreenElement) {
            if (el.requestFullscreen) el.requestFullscreen().catch(()=>{});
            else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen().catch(()=>{});
        }
    };
    document.addEventListener('click', goFull, { once: true });
    document.addEventListener('touchstart', goFull, { once: true, passive: true });
}


// Función para recargar SOLO el contenido (sin salir del Full Screen)
async function recargarSoloContenido() {
    // 1. Mostramos el esqueleto de carga
    $('#main').innerHTML = SK; 
    $('#res').hidden = true;
    
    // 2. Volvemos a pedir el catálogo al servidor (ignorando caché con ?_=)
    const U = ENV.DATA_URL || 'data/catalogo.json';
    try {
        const r = await fetch(U + '?_=' + Date.now(), { cache: 'no-store' });
        if (!r.ok) throw 0;
        const d = await r.json();
        
        // 3. Actualizamos la memoria (por si hay artículos nuevos o cambios)
        S('stv:cat', { u: U, d });
        
        // 4. Procesamos los datos como en boot()
        const RAW = Array.isArray(d) ? d : d.items || [];
        
        // Volvemos a aplicar los datos guardados de la API
        await enrichAll(RAW, true); 
        
        // 5. Filtramos y rearmamos el objeto global ITEMS
        ITEMS = RAW.filter(i => {
            if (!i || !i.id || !i.titulo || !i.portada) return false;
            i.opciones = (i.opciones || []).filter(o => o && o.url);
            i.generos = [].concat(i.generos || []).filter(Boolean);
            const T = i.temporadas || (i.episodios ? [{ nombre: 'Episodios', episodios: i.episodios }] : []);
            i.temporadas = [].concat(T).map(t => ({ nombre: t && t.nombre, episodios: [].concat(t && t.episodios || []).map(x => x && { ...x, opciones: [].concat(x.opciones || []).filter(o => o && o.url) }).filter(x => x && x.opciones.length) })).filter(t => t.episodios.length);
            if (!i.opciones.length && !i.temporadas.length) return false;
            BY[i.id] = i;
            return true;
        });

        // 6. Volvemos a calcular el orden y los "Nuevos"
        ITEMS.forEach((i,k)=>i._k=k);
const ord=i=>Date.parse(i.fecha)||TS[i.id]||0;
const yr=i=>parseInt(String(i.anio))||0;
const esNuevo=i=>NEW.includes(i.id)?1:0;
ITEMS.sort((a,b)=>{
    const nA=esNuevo(a), nB=esNuevo(b);
    if(nA!==nB) return nB-nA;
    const fA=Date.parse(a.fecha)||0, fB=Date.parse(b.fecha)||0;
    if(fA!==fB) return fB-fA;
    const yDiff=yr(b)-yr(a);
    if(yDiff!==0) return yDiff;
    return ord(b)-ord(a)||b._k-a._k;
});
S('stv:ts',TS);
        
        // 7. Pedimos a la API los datos nuevos en segundo plano
        enrichAll(RAW, false, () => {
            chips(); // Redibujamos los botones de categorías
            render(); // Redibujamos el Home
        });

    } catch (e) {
        // Si falla el internet, usamos lo que haya en memoria para que no se quede en blanco
        chips();
        render();
    }
}

boot();
})();