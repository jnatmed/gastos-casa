const express = require('express');
const path = require('path');
const session = require('express-session');
const twig = require('twig');
require('dotenv').config();

const app = express();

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
        secure: false, // Cambiar a true si usas HTTPS en el deploy final
        maxAge: 1000 * 60 * 60 * 24 // Duración: 1 día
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

// --- INICIO DEL SERVIDOR ---
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});