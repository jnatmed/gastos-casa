const express = require('express');
const path = require('path');
const session = require('express-session');
const twig = require('twig');
require('dotenv').config();

const app = express();

// --- RUTA DE SALUD (HEALTH CHECK) ---
// La ponemos al principio de todo para que sea ultra rápida
app.get('/ping', (req, res) => {
    res.status(200).send('pong');
});

// --- CONFIGURACIÓN DE MOTOR DE VISTAS (TWIG) ---
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'twig');

// --- MIDDLEWARES ---
app.use(express.urlencoded({ extended: true })); // Para leer datos de formularios
app.use(express.json()); // Para leer JSON
app.use(express.static(path.join(__dirname, '../public'))); // Archivos estáticos (CSS/JS)

// --- CONFIGURACIÓN DE SESIONES ---
app.use(session({
    secret: process.env.SESSION_SECRET, // Usamos la variable de tu .env
    resave: false,
    saveUninitialized: true,
    cookie: { 
            // En Render (producción) conviene que sea true si usas HTTPS
            secure: process.env.NODE_ENV === 'production', 
            maxAge: 1000 * 60 * 60 * 24 
    }
}));



// --- VARIABLE GLOBAL PARA VISTAS ---
// Esto permite saber si hay un usuario logueado en cualquier archivo .twig
app.use((req, res, next) => {
    res.locals.user = req.session.user || null;
    next();
});


// --- RUTAS (Las crearemos a continuación) ---
const indexRouter = require('./routes/index');
app.use('/', indexRouter);

// Este captura rutas que no existen
app.use((req, res) => {
    res.status(404).render('404.twig', { 
        title: 'No encontrado' 
    });
});

// Este captura errores de código o de Supabase (next(err))
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).render('500.twig', { 
        title: 'Error interno',
        mensaje: err.message 
    });
});


// --- INICIO DEL SERVIDOR ---
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});