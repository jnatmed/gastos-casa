const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const gastosController = require('../controllers/gastosController');
const authMiddleware = require('../middlewares/auth');

// Rutas Públicas
router.get('/login', authController.showLogin);
router.post('/login', authController.login);
router.get('/logout', authController.logout);

// Rutas Protegidas
router.get('/', authMiddleware, gastosController.mostrarDashboard);
router.get('/precios', authMiddleware, gastosController.mostrarPrecios);
router.get('/gastos/nuevo', authMiddleware, gastosController.formNuevoGasto);
router.post('/gastos/guardar', authMiddleware, gastosController.guardar);
router.get('/precios/nuevo', authMiddleware, gastosController.formNuevoPrecio);
router.post('/precios/guardar', authMiddleware, gastosController.guardarPrecio);
router.get('/exportar/pdf', gastosController.exportarPDF);

module.exports = router;