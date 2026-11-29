/* =====================================================================
   LoEntrego · Web — datos que vienen de la base (GET /api/publico/info)
   En loentrego.com: correos, redes y áreas de cobertura con su tarifa salen del
   servidor (se editan en el panel de sistema). En GitHub Pages se ve el HTML tal cual.
   Se carga antes que los demás scripts de la página.
   ===================================================================== */
(function () {
    'use strict';
    var REAL = /(^|\.)loentrego\.com$/.test(location.hostname);
    var datos = REAL
        ? fetch('/api/publico/info?sitio=web').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
        : Promise.resolve(null);

    // Los correos escritos en el HTML son el nombre de cada buzón; se cambian por los guardados en la base
    var BUZON = { 'ventas@loentrego.com': 'ventas', 'soporte@loentrego.com': 'soporte', 'dev@loentrego.com': 'tecnologia', 'contacto@loentrego.com': 'general' };
    function aplicarContacto(d) {
        if (!d) return;
        var c = d.correos || {}, redes = d.redes || {};
        var nuevo = function (viejo) { var k = BUZON[viejo]; return k && c[k] ? c[k] : null; };
        document.querySelectorAll('a[href^="mailto:"]').forEach(function (a) {
            var v = a.getAttribute('href').slice(7), n = nuevo(v);
            if (!n) return;
            a.setAttribute('href', 'mailto:' + n);
            if (a.textContent.trim() === v) a.textContent = n;
        });
        document.querySelectorAll('[data-copiar]').forEach(function (b) { var n = nuevo(b.dataset.copiar); if (n) b.dataset.copiar = n; });
        document.querySelectorAll('.contacto-texto').forEach(function (s) { var n = nuevo(s.textContent.trim()); if (n) s.textContent = n; });
        // Redes: el enlace guardado; si no hay, no se muestra
        [['r-ig', redes.instagram], ['r-fb', redes.facebook]].forEach(function (x) {
            document.querySelectorAll('a.red.' + x[0]).forEach(function (a) {
                if (x[1]) { a.href = x[1]; a.target = '_blank'; a.rel = 'noopener'; } else a.hidden = true;
            });
        });
    }
    datos.then(function (d) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { aplicarContacto(d); });
        else aplicarContacto(d);
    });

    // Áreas de cobertura: reemplaza el contenido de ZONAS (objeto de cada página) por las áreas activas de la base
    // y vuelve a pintar los botones. Si no hay servidor, deja lo del HTML.
    var COLORES = ['#B5DB2E', '#FF8A1F', '#4F8DFF', '#FF8FB1', '#8FD3FF', '#C3B9FF', '#7EE0C3', '#FFB547'];
    function zonas(ZONAS, contenedor, clase) {
        clase = clase || 'zona-btn';
        return datos.then(function (d) {
            if (!d || !Array.isArray(d.areas) || !d.areas.length) return;
            Object.keys(ZONAS).forEach(function (k) { delete ZONAS[k]; });
            d.areas.forEach(function (a, i) {
                var g = a.geometria, polis = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
                ZONAS['a' + a.id] = {
                    nombre: a.nombre, texto: a.nombre, color: COLORES[i % COLORES.length], tarifa: Number(a.tarifa) || 0, recargo: 0,
                    // GeoJSON es [lon, lat]; Leaflet usa [lat, lng]
                    coords: polis.map(function (p) { return p.map(function (anillo) { return anillo.map(function (c) { return [c[1], c[0]]; }); }); })
                };
            });
            if (!contenedor) return;
            contenedor.querySelectorAll('.' + clase + ':not([data-zona="todas"])').forEach(function (b) { b.remove(); });
            Object.keys(ZONAS).forEach(function (k) {
                var z = ZONAS[k], b = document.createElement('button');
                b.type = 'button'; b.className = clase; b.dataset.zona = k;
                b.setAttribute('aria-pressed', 'false'); b.style.setProperty('--c', z.color);
                b.appendChild(document.createElement('i')); b.appendChild(document.createTextNode(z.nombre));
                contenedor.appendChild(b);
            });
        });
    }

    window.LEPublico = { real: REAL, datos: datos, zonas: zonas };
})();
