const supabase = require('../config/supabase');

const gastosController = {
    mostrarDashboard: async (req, res) => {
        const userId = req.session.user.id;

        // 1. Calcular rango del mes actual
        const ahora = new Date();
        const primerDia = new Date(ahora.getFullYear(), ahora.getMonth(), 1).toISOString();
        const ultimoDia = new Date(ahora.getFullYear(), ahora.getMonth() + 1, 0).toISOString();

        // 2. Traer los últimos 5 gastos (con su categoría)
        const { data: ultimosGastos } = await supabase
            .from('gastos')
            .select('*, categorias(nombre)')
            .eq('user_id', userId)
            .order('fecha', { ascending: false })
            .limit(5);

        // 3. Traer la suma total de gastos del mes
        const { data: gastosMes, error: errSuma } = await supabase
            .from('gastos')
            .select('monto')
            .eq('user_id', userId)
            .gte('fecha', primerDia)
            .lte('fecha', ultimoDia);

        // 4. Sumar los montos con un reduce
        const totalMes = gastosMes ? gastosMes.reduce((acc, g) => acc + parseFloat(g.monto), 0) : 0;

        res.render('index', { 
            title: 'Mi Tablero', 
            gastos: ultimosGastos || [],
            totalMes: totalMes.toFixed(2) // Enviamos el total formateado
        });
    },

    formNuevoGasto: async (req, res) => {
        const userId = req.session.user.id; // Esto saca el ID de la sesión actual

        const { data: categorias, error } = await supabase
            .from('categorias')
            .select('*')
            .eq('user_id', userId); // Filtra para que solo veas tus categorías

        if (error) console.error(error);

        res.render('nuevo-gasto', { categorias: categorias || [] });
    },
    // Procesa el guardado
    guardar: async (req, res) => {
        const { monto, destinatario, medio_pago } = req.body;
        const userId = req.session.user.id;

        const { error } = await supabase
            .from('gastos')
            .insert([{ 
                monto, 
                destinatario, 
                medio_pago, 
                user_id: userId,
                fecha: new Date() 
            }]);

        if (error) {
            console.error(error);
            return res.send("Error al guardar");
        }

        res.redirect('/');
    },
    mostrarPrecios: async (req, res) => {
        const userId = req.session.user.id;

        const { data: precios, error } = await supabase
            .from('historial_precios')
            .select(`
                *,
                productos (nombre, presentacion)
            `)
            .eq('user_id', userId)
            .order('fecha', { ascending: false });

        if (error) {
            console.error('Error al obtener precios:', error);
        }

        res.render('precios', { 
            title: 'Historial de Precios', 
            precios: precios || [] 
        });
    },      
    formNuevoPrecio: async (req, res) => {
        const userId = req.session.user.id;

        // Traemos productos y categorías para los desplegables
        const { data: productos } = await supabase.from('productos').select('*').eq('user_id', userId);
        const { data: categorias } = await supabase.from('categorias').select('*').eq('user_id', userId);

        res.render('nuevo-precio', { 
            title: 'Cargar Precio', 
            productos: productos || [],
            categorias: categorias || []
        });
    },

    guardarPrecio: async (req, res) => {
        const { producto_id, nuevo_producto_nombre, categoria_id, precio, comercio, es_promo, promo_vence, notas } = req.body;
        const userId = req.session.user.id;
        let finalProductoId = producto_id;

        // Si el usuario escribió un nombre en "Nuevo Producto", lo creamos primero
        if (!producto_id && nuevo_producto_nombre) {
            const { data: nuevoProd, error: errProd } = await supabase
                .from('productos')
                .insert([{ 
                    nombre: nuevo_producto_nombre, 
                    categoria_id, 
                    user_id: userId 
                }])
                .select()
                .single();
            
            if (errProd) return res.send("Error creando producto");
            finalProductoId = nuevoProd.id;
        }

        // Insertamos en historial_precios
        const { error } = await supabase
            .from('historial_precios')
            .insert([{
                producto_id: finalProductoId,
                precio,
                comercio,
                es_promo: es_promo === 'on',
                promo_vence: promo_vence || null,
                notas,
                user_id: userId,
                fecha: new Date()
            }]);

        if (error) return res.send("Error guardando precio");
        res.redirect('/precios');
    },
    exportarPDF: async (req, res, next) => {
        try {
            // 1. Validar si existe la sesión del usuario (Juan Manuel Natello)
            if (!req.session || !req.session.user) {
                console.error("Sesión perdida tras reinicio del servidor");
                // Usamos 401 porque es un error de autenticación
                return res.status(401).render('500.twig', { 
                    title: 'Sesión Expirada',
                    mensaje: "Tu sesión ha expirado (posible reinicio del servidor). Por favor, volvé a iniciar sesión." 
                });
            }

            const userId = req.session.user.id;
            const PDFDocument = require('pdfkit');

            // 2. Traer datos de Supabase filtrados por el usuario actual
            const { data: gastos, error } = await supabase
                .from('gastos')
                .select('*, categorias(nombre)')
                .eq('user_id', userId)
                .order('fecha', { ascending: false });

            // Manejo de error de base de datos
            if (error) {
                console.error("Error al obtener datos de Supabase:", error);
                return res.status(500).render('500.twig', { 
                    title: 'Error de Datos',
                    mensaje: "No pudimos conectar con la base de datos para generar el PDF." 
                });
            }

            // 3. Iniciar la generación del PDF
            const doc = new PDFDocument();
            const filename = `Reporte_Gastos_${Date.now()}.pdf`;

            // Configurar cabeceras de respuesta para descarga
            res.setHeader('Content-disposition', `attachment; filename="${filename}"`);
            res.setHeader('Content-type', 'application/pdf');

            doc.pipe(res);

            // Estilo del Reporte
            doc.fontSize(22).text('Reporte de Gastos Personales', { align: 'center' });
            doc.moveDown();
            doc.fontSize(10).text(`Generado por: ${req.session.user.email || 'Usuario'}`);
            doc.text(`Fecha: ${new Date().toLocaleDateString()}`);
            doc.moveDown();
            doc.text('------------------------------------------------------------');
            doc.moveDown();

            // Verificar si hay gastos para mostrar
            if (!gastos || gastos.length === 0) {
                doc.fontSize(12).text('No se encontraron registros de gastos.');
            } else {
                gastos.forEach(g => {
                    doc.fontSize(12).text(`${new Date(g.fecha).toLocaleDateString()} - ${g.destinatario}`, { bold: true });
                    doc.fontSize(10).text(`Monto: $${g.monto} | Pago: ${g.medio_pago}`);
                    doc.text(`Categoría: ${g.categorias ? g.categorias.nombre : 'N/A'}`);
                    doc.moveDown(0.5);
                });
            }

            doc.end();

        } catch (err) {
            // Al usar next(err), Express redirige automáticamente a tu middleware de 500.twig
            console.error("Error fatal en el controlador de PDF:", err);
            next(err);
        }
    },

};

module.exports = gastosController;